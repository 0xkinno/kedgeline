// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {SignatureChecker} from "@openzeppelin/contracts/utils/cryptography/SignatureChecker.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";
import {ICircuits} from "./interfaces/ITapeOut.sol";
import {KedgelineBase} from "./KedgelineBase.sol";

/// @title KedgelineCrew
/// @notice The daily settlement, crew testimony, repatriation, sign-off and release logic of the wage chest. It is deployed by the
///         chest's constructor and reached only through the chest's delegatecall fallback, so it runs on the chest's storage and
///         emits the chest's events. It holds no state of its own, has no owner and cannot be replaced.
contract KedgelineCrew is KedgelineBase {
    constructor(Pins memory p) KedgelineBase(p) {}

    /// @notice Anyone may call. Closes up to `maxDays` ship days: runs the Flare chip once per day and applies what it says.
    function settle(uint256 vesselId, uint32 maxDays) external nonReentrant returns (uint32 processed) {
        Vessel storage v = _vessel(vesselId);
        if (maxDays > MAX_SETTLE_DAYS) maxDays = MAX_SETTLE_DAYS;
        if (v.abandoned) return 0;
        if (!_checkChip(vesselId, v)) return 0;
        if (v.aboard == 0) {
            v.lastTick = uint40(block.timestamp);
            return 0;
        }
        while (processed < maxDays && !v.abandoned && block.timestamp >= uint256(v.lastTick) + v.shipDay) {
            v.lastTick += v.shipDay;
            processed++;
            _run(vesselId, v, true, _funded(vesselId, v), false, 1);
            if (v.aboard == 0) {
                v.lastTick = uint40(block.timestamp);
                break;
            }
        }
    }

    /// @notice Crew testimony that food, water, fuel or medical care has run out (kind 1 to 4). At least half of the berths
    ///         aboard must sign, each with the key that currently holds its berth chip. Anyone may relay the signatures.
    function testify(uint256 vesselId, uint8 kind, uint32 day, BerthSig[] calldata sigs) external nonReentrant {
        Vessel storage v = _vessel(vesselId);
        if (v.abandoned) revert Abandoned();
        if (kind < 1 || kind > 4) revert BadKind();
        if (!_checkChip(vesselId, v)) revert Drifted();
        uint32 today = uint32((block.timestamp - v.created) / v.shipDay);
        if (day > today || today - day > 30) revert TestimonyStale();
        uint256 seen;
        uint32 voices;
        for (uint256 i; i < sigs.length; i++) {
            uint32 bi = sigs[i].berthIndex;
            Berth storage b = _berth(vesselId, bi);
            if (b.status != S_ABOARD) revert NotAboard();
            if (seen & (uint256(1) << bi) != 0) revert TestimonyDuplicate(bi);
            seen |= uint256(1) << bi;
            bytes32 digest = _hashTypedDataV4(keccak256(abi.encode(TESTIMONY_TYPEHASH, vesselId, kind, day, bi)));
            address holder = ICircuits(b.circuits).ownerOf(b.tokenId);
            if (!SignatureChecker.isValidSignatureNow(holder, digest, sigs[i].sig)) revert TestimonyBadSignature(bi);
            voices++;
        }
        uint32 need = (v.aboard + 1) / 2;
        if (voices < need) revert TestimonyQuorum(voices, need);
        _push(vesselId, K_TESTIMONY, kind, voices);
        emit Testimony(vesselId, kind, day, voices);
        _run(vesselId, v, false, false, true, 2);
    }

    /// @notice A crew member signs a request to be repatriated. The owner must confirm within 14 ship days or the chip lights.
    function requestRepatriation(uint256 vesselId, uint32 berthIndex, bytes calldata sig) external {
        Vessel storage v = _vessel(vesselId);
        Berth storage b = _berth(vesselId, berthIndex);
        if (v.abandoned) revert Abandoned();
        if (b.status != S_ABOARD) revert NotAboard();
        if (b.repatReqAt != 0) revert RepatPending();
        bytes32 digest = _hashTypedDataV4(keccak256(abi.encode(REPAT_TYPEHASH, vesselId, berthIndex)));
        if (!SignatureChecker.isValidSignatureNow(ICircuits(b.circuits).ownerOf(b.tokenId), digest, sig)) revert BadSignature();
        b.repatReqAt = uint40(block.timestamp);
        b.repatDue = uint40(block.timestamp + uint256(REPAT_LIMIT_DAYS) * v.shipDay);
        b.repatConfirmed = false;
        _push(vesselId, K_REPAT_REQUESTED, berthIndex, 0);
        emit RepatriationRequested(vesselId, berthIndex, b.repatDue);
    }

    /// @notice The owner confirms repatriation with the crew member's countersignature.
    function confirmRepatriation(uint256 vesselId, uint32 berthIndex, bytes calldata crewSig) external {
        Vessel storage v = _vessel(vesselId);
        Berth storage b = _berth(vesselId, berthIndex);
        if (msg.sender != v.owner) revert NotVesselOwner();
        if (b.repatReqAt == 0 || b.repatConfirmed) revert RepatNotPending();
        bytes32 digest = _hashTypedDataV4(keccak256(abi.encode(REPAT_CONFIRM_TYPEHASH, vesselId, berthIndex)));
        if (!SignatureChecker.isValidSignatureNow(ICircuits(b.circuits).ownerOf(b.tokenId), digest, crewSig)) revert BadSignature();
        b.repatConfirmed = true;
        _push(vesselId, K_REPAT_CONFIRMED, berthIndex, 0);
        emit RepatriationConfirmed(vesselId, berthIndex);
    }

    /// @notice Beat the chip with the REPAT input if a repatriation request has been ignored past its limit. Anyone may call.
    function pokeRepatriation(uint256 vesselId) external nonReentrant {
        Vessel storage v = _vessel(vesselId);
        if (v.abandoned) revert Abandoned();
        if (!_checkChip(vesselId, v)) revert Drifted();
        if (!_repatOverdue(vesselId)) revert RepatNotPending();
        _run(vesselId, v, false, false, false, 3);
    }

    /// @notice End of contract. The crew member signs "paid in full"; his berth reserve unlocks to the owner.
    function signOff(uint256 vesselId, uint32 berthIndex, bytes calldata crewSig) external nonReentrant {
        Vessel storage v = _vessel(vesselId);
        Berth storage b = _berth(vesselId, berthIndex);
        if (b.status != S_ABOARD) revert NotAboard();
        if (block.timestamp < b.termEnd && !b.repatConfirmed) revert TermNotEnded();
        if (b.arrears != 0) revert ArrearsOutstanding();
        bytes32 digest = _hashTypedDataV4(keccak256(abi.encode(SIGNOFF_TYPEHASH, vesselId, berthIndex)));
        if (!SignatureChecker.isValidSignatureNow(ICircuits(b.circuits).ownerOf(b.tokenId), digest, crewSig)) revert BadSignature();
        uint256 share = _required(b);
        b.status = S_SIGNED_OFF;
        v.aboard -= 1;
        v.requiredAboard -= share;
        v.reserveLocked -= share;
        v.reserveFree += share;
        _push(vesselId, K_SIGNED_OFF, berthIndex, uint64(share));
        emit SignedOff(vesselId, berthIndex);
    }

    /// @notice After 30 ship days of drift the crew's guarantee can be released without the chip.
    function releaseOnDrift(uint256 vesselId) external nonReentrant {
        Vessel storage v = _vessel(vesselId);
        if (!v.drift) revert NotDrifted();
        if (v.abandoned) revert Abandoned();
        if (block.timestamp < uint256(v.driftSince) + uint256(DRIFT_GRACE_DAYS) * v.shipDay) revert DriftGraceNotElapsed();
        if (v.aboard == 0) revert NotAboard();
        v.abandoned = true;
        _push(vesselId, K_LIT, 0, v.unpaidDays);
        emit FlareLit(vesselId, v.unpaidDays, 4);
        _release(vesselId, v);
    }

    /// @dev Called once, on the rising edge of the latch. Running funds first cover arrears; then each berth aboard receives its
    ///      whole reserve share (four months plus the fare); then whatever else the owner put into the vessel is split between the crew,
    ///      because after the light the owner can take nothing back. Fees are never taken from crew money.
    function _release(uint256 vesselId, Vessel storage v) internal {
        Berth[] storage bs = _b[vesselId];
        uint256 n = bs.length;
        uint32 crewCount;
        uint256 total;
        // 1. arrears from the running account
        for (uint256 i; i < n; i++) {
            Berth storage b = bs[i];
            if (b.status != S_ABOARD) continue;
            crewCount++;
            uint256 a = b.arrears;
            if (a > 0 && v.running > 0) {
                uint256 pay = a > v.running ? v.running : a;
                v.running -= pay;
                b.arrears = uint128(a - pay);
                total += pay;
                _payBerth(b.account, pay);
            }
        }
        // 2. each berth's reserve share
        for (uint256 i; i < n; i++) {
            Berth storage b = bs[i];
            if (b.status != S_ABOARD) continue;
            uint256 share = _required(b);
            v.reserveLocked -= share;
            total += share;
            _payBerth(b.account, share);
        }
        // 3. everything else the owner put in goes to the crew, equally; the remainder goes to the first berth aboard
        uint256 rest = v.reserveLocked + v.reserveFree + v.running;
        v.reserveLocked = 0;
        v.reserveFree = 0;
        v.running = 0;
        if (rest > 0 && crewCount > 0) {
            uint256 per = rest / crewCount;
            uint256 dust = rest - per * crewCount;
            bool first = true;
            for (uint256 i; i < n; i++) {
                Berth storage b = bs[i];
                if (b.status != S_ABOARD) continue;
                uint256 amt = per + (first ? dust : 0);
                first = false;
                if (amt > 0) _payBerth(b.account, amt);
                total += amt;
            }
        }
        // 4. close the berths and tell each crew member
        for (uint256 i; i < n; i++) {
            Berth storage b = bs[i];
            if (b.status != S_ABOARD) continue;
            b.status = S_RELEASED;
            _notifyBerth(vesselId, v, uint32(i), "Guarantee released", string.concat("Abandonment rule met on ", v.name, ". Your guarantee is in your berth account."));
        }
        v.aboard = 0;
        v.requiredAboard = 0;
        _push(vesselId, K_RELEASED, 0, uint64(total));
        emit Released(vesselId, total, crewCount);
    }

    function _notifyAll(uint256 vesselId, Vessel storage v, string memory subject, string memory body) internal {
        uint256 n = _b[vesselId].length;
        for (uint256 i; i < n; i++) if (_b[vesselId][i].status == S_ABOARD) _notifyBerth(vesselId, v, uint32(i), subject, body);
    }

    function _notifyBerth(uint256 vesselId, Vessel storage, uint32 berthIndex, string memory subject, string memory body) internal {
        Berth storage b = _b[vesselId][berthIndex];
        bytes memory payload = abi.encodePacked(
            bytes4(0x54530200), // "TS", version 2, kind 0 (public), TAP-10 section 15.2
            '{"v":1,"kind":"message","subject":"', subject, '","body":"', body, '","ts":', Strings.toString(block.timestamp), "}"
        );
        bytes32 ref = keccak256(abi.encodePacked(vesselId, berthIndex, block.timestamp, subject));
        bool ok;
        try HUB.send{gas: NOTICE_GAS}(HARBOUR_CIRCUITS, HARBOUR_ID, _endpoint(b.account), ref, payload) returns (uint256) {
            ok = true;
            noticesSent++;
        } catch {
            noticesFailed++;
        }
        emit NoticeSent(vesselId, berthIndex, ok);
    }

    function _run(uint256 vesselId, Vessel storage v, bool tick, bool paid, bool testimony, uint8 cause) internal {
        (bytes memory ns, bytes memory o) =
            ICircuits(FLARE_CPU).step(FLARE_ID, abi.encodePacked(v.chipState), abi.encodePacked(bytes1(_inputs(vesselId, v, tick, paid, testimony))));
        if (ns.length != 1 || o.length != 1) revert ChipShape();
        v.chipState = bytes1(uint8(ns[0]) & 0x7f);
        uint8 out = uint8(o[0]) & 0x3f;
        v.surplusOk = (out & O_SURPLUS_OK) != 0;
        uint256 n = _b[vesselId].length;
        if ((out & O_PAY_DAY) != 0) {
            uint256 total;
            uint32 count;
            for (uint256 i; i < n; i++) {
                Berth storage b = _b[vesselId][i];
                if (b.status != S_ABOARD) continue;
                uint256 amt = uint256(b.arrears) + b.dayWage;
                b.arrears = 0;
                b.paidDays += 1;
                v.running -= amt;
                total += amt;
                count++;
                _payBerth(b.account, amt);
            }
            v.unpaidDays = 0;
            v.warned = false;
            _push(vesselId, K_DAY_PAID, 0, uint64(total));
            emit DayPaid(vesselId, total, count);
        }
        if ((out & O_ACCRUE) != 0) {
            for (uint256 i; i < n; i++) {
                Berth storage b = _b[vesselId][i];
                if (b.status == S_ABOARD) b.arrears += b.dayWage;
            }
            v.unpaidDays += 1;
            _push(vesselId, K_DAY_UNPAID, 0, v.unpaidDays);
            emit DayUnpaid(vesselId, v.unpaidDays);
        }
        if ((out & O_WARN) != 0 && !v.warned) {
            v.warned = true;
            _push(vesselId, K_WARNED, 0, v.unpaidDays);
            emit Warned(vesselId, v.unpaidDays);
            _notifyAll(vesselId, v, "Wages overdue", string.concat("Day ", Strings.toString(v.unpaidDays), " unpaid on ", v.name, ". Your guarantee is on board."));
        }
        if ((out & O_ABANDONED) != 0 && !v.abandoned) {
            v.abandoned = true;
            _push(vesselId, K_LIT, 0, v.unpaidDays);
            emit FlareLit(vesselId, v.unpaidDays, cause);
        }
        if ((out & O_RELEASE) != 0) _release(vesselId, v);
    }
}
