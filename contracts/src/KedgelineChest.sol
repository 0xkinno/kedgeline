// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {SignatureChecker} from "@openzeppelin/contracts/utils/cryptography/SignatureChecker.sol";
import {IERC721Receiver} from "@openzeppelin/contracts/token/ERC721/IERC721Receiver.sol";
import {ICircuits} from "./interfaces/ITapeOut.sol";
import {KedgelineBase} from "./KedgelineBase.sol";
import {KedgelineCrew} from "./KedgelineCrew.sol";

/// @title KedgelineChest
/// @notice Wage chest for seafarers. One address, many vessels, no owner, no pause, no upgrade.
///         A shipowner locks four months of wages plus the fare home per berth before anyone signs on.
///         A TapeOut sequential chip (the Flare chip) counts unpaid ship days and holds a latch that nobody
///         can clear. When the latch lights, the whole reserve moves to the berth accounts of the crew.
/// @dev    Settlement, testimony, repatriation, sign-off and release live in the immutable KedgelineCrew module, which this contract
///         creates in its constructor and reaches by delegatecall for any selector it does not implement itself.
contract KedgelineChest is KedgelineBase, IERC721Receiver {
    address public immutable CREW_MODULE;

    constructor(Pins memory p) KedgelineBase(p) {
        CREW_MODULE = address(new KedgelineCrew(p));
    }

    /// @notice The pinned parts, for verification.
    function pins() external view returns (Pins memory r) {
        r.factory = address(FACTORY);
        r.hub = address(HUB);
        r.opener = address(OPENER);
        r.token = address(TOKEN);
        r.flareCpu = FLARE_CPU;
        r.flareId = FLARE_ID;
        r.flareHash = FLARE_HASH;
        r.canary = bytes4(CANARY_STATE) | (bytes4(CANARY_IN) >> 8) | (bytes4(CANARY_NS) >> 16) | (bytes4(CANARY_OUT) >> 24);
        r.gangwayCpu = GANGWAY_CPU;
        r.gangwayId = GANGWAY_ID;
        r.gangwayHash = GANGWAY_HASH;
        r.harbourCircuits = HARBOUR_CIRCUITS;
        r.harbourId = HARBOUR_ID;
        r.feeBps = FEE_BPS;
        r.treasury = TREASURY;
    }

    fallback() external {
        address m = CREW_MODULE;
        assembly ("memory-safe") {
            let ptr := mload(0x40)
            calldatacopy(ptr, 0, calldatasize())
            let ok := delegatecall(gas(), m, ptr, calldatasize(), 0, 0)
            returndatacopy(ptr, 0, returndatasize())
            if iszero(ok) { revert(ptr, returndatasize()) }
            return(ptr, returndatasize())
        }
    }

    struct VesselView {
        address owner;
        string name;
        bytes32 imoHash;
        uint32 shipDay;
        uint8 thCode;
        uint40 created;
        uint40 lastTick;
        bytes1 chipState;
        uint256 reserveLocked;
        uint256 reserveFree;
        uint256 running;
        uint256 requiredAboard;
        uint32 unpaidDays;
        uint32 aboard;
        uint32 berthCount;
        uint32 logCount;
        bool abandoned;
        bool drift;
        bool surplusOk;
        uint40 driftSince;
    }

    /// @notice Register a vessel. `shipDay` is the length of one ship day in seconds (a real vessel uses 86400).
    ///         `thCode` picks the abandonment threshold: 0 = 60 days (the Convention), 1 = 45, 2 = 30, 3 = 21, 4 = 14, 5 = 7, 6 = 3, 7 = 1.
    ///         There is no code for anything looser than 60 days.
    function registerVessel(string calldata name, bytes32 imoHash, uint32 shipDay, uint8 thCode) external returns (uint256 vesselId) {
        if (shipDay < 20 || shipDay > 1 days) revert BadShipDay();
        if (thCode > 7) revert BadThreshold(thCode);
        bytes memory nb = bytes(name);
        if (nb.length == 0 || nb.length > 48) revert BadName();
        for (uint256 i; i < nb.length; i++) {
            bytes1 ch = nb[i];
            if (ch < 0x20 || ch == 0x22 || ch == 0x5c || ch == 0x7f) revert BadName();
        }
        vesselId = ++vesselCount;
        Vessel storage v = _v[vesselId];
        v.owner = msg.sender;
        v.shipDay = shipDay;
        v.thCode = thCode;
        v.surplusOk = true;
        v.created = uint40(block.timestamp);
        v.imoHash = imoHash;
        v.name = name;
        _push(vesselId, K_REGISTERED, 0, 0);
        emit VesselRegistered(vesselId, msg.sender, name, shipDay, thCode);
    }

    /// @notice Receives a berth chip from the vessel owner (data = abi.encode(vesselId, monthlyWage, fare, termDays, termsHash))
    ///         or the harbour circuit (no data).
    function onERC721Received(address, address from, uint256 tokenId, bytes calldata data) external returns (bytes4) {
        if (msg.sender == HARBOUR_CIRCUITS && tokenId == HARBOUR_ID) return IERC721Receiver.onERC721Received.selector;
        if (!FACTORY.isCPU(msg.sender)) revert NotACircuit();
        (uint256 vesselId, uint128 monthlyWage, uint128 fare, uint32 termDays, bytes32 termsHash) =
            abi.decode(data, (uint256, uint128, uint128, uint32, bytes32));
        Vessel storage v = _vessel(vesselId);
        if (from != v.owner) revert NotVesselOwner();
        if (v.abandoned) revert Abandoned();
        if (monthlyWage == 0 || termDays == 0) revert BadBerth();
        if (monthlyWage % 30 != 0) revert WageNotDivisibleBy30();
        if (_b[vesselId].length >= MAX_BERTHS) revert TooManyBerths();
        address account = OPENER.accountOf(msg.sender, tokenId);
        uint32 idx = uint32(_b[vesselId].length);
        _b[vesselId].push(
            Berth({
                circuits: msg.sender,
                tokenId: tokenId,
                account: account,
                crew: address(0),
                monthlyWage: monthlyWage,
                dayWage: monthlyWage / 30,
                fare: fare,
                arrears: 0,
                signedOn: 0,
                termEnd: 0,
                termDays: termDays,
                paidDays: 0,
                status: S_HELD,
                repatConfirmed: false,
                repatReqAt: 0,
                repatDue: 0,
                termsHash: termsHash
            })
        );
        _push(vesselId, K_BERTH_ADDED, idx, uint64(monthlyWage));
        emit BerthAdded(vesselId, idx, msg.sender, tokenId, account, monthlyWage, fare);
        return IERC721Receiver.onERC721Received.selector;
    }

    /// @notice Lock reserve for a vessel. The protocol fee is charged on top, to the payer, never taken from crew money.
    function lockReserve(uint256 vesselId, uint256 amount) external nonReentrant {
        uint256 fee = _lockChecks(vesselId, amount);
        _pull(msg.sender, amount + fee);
        _afterLock(vesselId, amount, fee);
    }

    function lockReserveWithAuthorization(uint256 vesselId, uint256 amount, address from, uint256 validAfter, uint256 validBefore, bytes32 nonce, uint8 v, bytes32 r, bytes32 s)
        external
        nonReentrant
    {
        uint256 fee = _lockChecks(vesselId, amount);
        TOKEN.receiveWithAuthorization(from, address(this), amount + fee, validAfter, validBefore, nonce, v, r, s);
        _afterLock(vesselId, amount, fee);
    }

    function fundRunning(uint256 vesselId, uint256 amount) external nonReentrant {
        _fundChecks(vesselId, amount);
        _pull(msg.sender, amount);
        _afterFund(vesselId, amount);
    }

    function fundRunningWithAuthorization(uint256 vesselId, uint256 amount, address from, uint256 validAfter, uint256 validBefore, bytes32 nonce, uint8 v, bytes32 r, bytes32 s)
        external
        nonReentrant
    {
        _fundChecks(vesselId, amount);
        TOKEN.receiveWithAuthorization(from, address(this), amount, validAfter, validBefore, nonce, v, r, s);
        _afterFund(vesselId, amount);
    }

    function _lockChecks(uint256 vesselId, uint256 amount) internal view returns (uint256 fee) {
        Vessel storage v = _vessel(vesselId);
        if (v.abandoned) revert Abandoned();
        if (amount == 0) revert ZeroAmount();
        fee = (amount * FEE_BPS) / 10_000;
    }

    function _afterLock(uint256 vesselId, uint256 amount, uint256 fee) internal {
        _v[vesselId].reserveLocked += amount;
        if (fee > 0) _pushOut(TREASURY, fee);
        _push(vesselId, K_RESERVE_LOCKED, 0, uint64(amount));
        emit ReserveLocked(vesselId, msg.sender, amount, fee);
    }

    function _fundChecks(uint256 vesselId, uint256 amount) internal view {
        Vessel storage v = _vessel(vesselId);
        if (v.abandoned) revert Abandoned();
        if (amount == 0) revert ZeroAmount();
    }

    function _afterFund(uint256 vesselId, uint256 amount) internal {
        _v[vesselId].running += amount;
        _push(vesselId, K_RUNNING_FUNDED, 0, uint64(amount));
        emit RunningFunded(vesselId, msg.sender, amount);
    }

    /// @notice Sign the articles. The Gangway chip refuses unless the reserve is locked, the terms match, the vessel is not
    ///         abandoned, the berth is free, the term is within 330 days and the signature is the crew member's own.
    function signOn(uint256 vesselId, uint32 berthIndex, Articles calldata a, bytes calldata sig) external nonReentrant {
        Vessel storage v = _vessel(vesselId);
        Berth storage b = _berth(vesselId, berthIndex);
        uint8 code = _gangway(v, b, vesselId, berthIndex, a, sig);
        if (code == 255) revert GangwayDrift();
        if (code != 0) revert SignOnRefused(code);
        if (v.aboard == 0) v.lastTick = uint40(block.timestamp);
        b.status = S_ABOARD;
        b.crew = a.crew;
        b.signedOn = uint40(block.timestamp);
        b.termEnd = uint40(block.timestamp + uint256(b.termDays) * v.shipDay);
        v.aboard += 1;
        v.requiredAboard += _required(b);
        ICircuits(b.circuits).transferFrom(address(this), a.crew, b.tokenId);
        _push(vesselId, K_SIGNED_ON, berthIndex, uint64(b.monthlyWage));
        emit SignedOn(vesselId, berthIndex, a.crew);
    }

    /// @notice What the Gangway chip would say about this sign-on right now: 0 means allowed, 255 means chip drift.
    function previewSignOn(uint256 vesselId, uint32 berthIndex, Articles calldata a, bytes calldata sig) external view returns (uint8) {
        return _gangway(_vessel(vesselId), _berth(vesselId, berthIndex), vesselId, berthIndex, a, sig);
    }

    function _gangway(Vessel storage v, Berth storage b, uint256 vesselId, uint32 berthIndex, Articles calldata a, bytes calldata sig) internal view returns (uint8) {
        if (keccak256(ICircuits(GANGWAY_CPU).netlist(GANGWAY_ID)) != GANGWAY_HASH) return 255;
        bool reserveOk = v.reserveLocked >= v.requiredAboard + _required(b);
        bool termsOk = a.vesselId == vesselId && a.berthIndex == berthIndex && a.monthlyWage == b.monthlyWage && a.fare == b.fare && a.termDays == b.termDays
            && a.termsHash == b.termsHash;
        bool free_ = b.status == S_HELD;
        bool termOk = b.termDays > 0 && b.termDays <= MAX_TERM_DAYS;
        bool signerOk = a.crew != address(0) && SignatureChecker.isValidSignatureNow(a.crew, _articlesDigest(a), sig);
        uint8 inputs = (reserveOk ? 1 : 0) | (termsOk ? 2 : 0) | (v.abandoned ? 4 : 0) | (free_ ? 8 : 0) | (termOk ? 16 : 0) | (signerOk ? 32 : 0);
        bytes memory o = ICircuits(GANGWAY_CPU).eval(GANGWAY_ID, abi.encodePacked(bytes1(inputs)));
        if (o.length != 1) revert ChipShape();
        uint8 out = uint8(o[0]);
        return (out & 1) == 1 ? 0 : (out >> 1) & 7;
    }

    function _articlesDigest(Articles calldata a) internal view returns (bytes32) {
        return _hashTypedDataV4(keccak256(abi.encode(ARTICLES_TYPEHASH, a.vesselId, a.berthIndex, a.crew, a.monthlyWage, a.fare, a.termDays, a.termsHash)));
    }

    /// @notice Run the chip on the next due day without changing anything.
    /// @return daysDue ship days waiting to be closed
    /// @return paidNext whether the running account covers the next day
    /// @return outputs flare outputs for the next day (bit 0 PAY_DAY, 1 ACCRUE, 2 ABANDONED, 3 RELEASE, 4 WARN, 5 SURPLUS_OK)
    function previewSettle(uint256 vesselId) external view returns (uint32 daysDue, bool paidNext, uint8 outputs) {
        Vessel storage v = _vessel(vesselId);
        if (v.abandoned || v.aboard == 0 || v.drift) return (0, false, 0);
        uint256 next = uint256(v.lastTick) + v.shipDay;
        if (block.timestamp < next) return (0, false, 0);
        daysDue = uint32((block.timestamp - v.lastTick) / v.shipDay);
        paidNext = _funded(vesselId, v);
        (, bytes memory o) = ICircuits(FLARE_CPU).step(FLARE_ID, abi.encodePacked(v.chipState), abi.encodePacked(bytes1(_inputs(vesselId, v, true, paidNext, false))));
        if (o.length != 1) revert ChipShape();
        outputs = uint8(o[0]) & 0x3f;
    }

    /// @notice Owner takes back money that is truly surplus: freed reserve, reserve above what the crew aboard require, and
    ///         running funds above arrears plus one day of wages. Refused after the light, while wages are in arrears, or on chip drift.
    function withdrawSurplus(uint256 vesselId, uint256 amount) external nonReentrant {
        Vessel storage v = _vessel(vesselId);
        if (msg.sender != v.owner) revert NotVesselOwner();
        if (v.abandoned || !v.surplusOk) revert SurplusForbidden();
        if (!_checkChip(vesselId, v)) revert Drifted();
        if (amount == 0) revert ZeroAmount();
        uint256 fromFree = amount > v.reserveFree ? v.reserveFree : amount;
        uint256 left = amount - fromFree;
        uint256 excessReserve = v.reserveLocked > v.requiredAboard ? v.reserveLocked - v.requiredAboard : 0;
        uint256 fromReserve = left > excessReserve ? excessReserve : left;
        left -= fromReserve;
        uint256 floor = _arrearsSum(vesselId) + _dayWageSum(vesselId);
        uint256 excessRunning = v.running > floor ? v.running - floor : 0;
        if (left > excessRunning) revert NothingToWithdraw();
        v.reserveFree -= fromFree;
        v.reserveLocked -= fromReserve;
        v.running -= left;
        _push(vesselId, K_WITHDRAWN, 0, uint64(amount));
        emit SurplusWithdrawn(vesselId, amount);
        _pushOut(v.owner, amount);
    }

    /// @notice Anyone may ask the chest to re-check the pinned Flare chip. A changed netlist or canary freezes the owner, never the crew.
    function checkChip(uint256 vesselId) external returns (bool ok) {
        return _checkChip(vesselId, _vessel(vesselId));
    }

    /// @notice Retry a payment that failed to push, to the berth account itself.
    function claim(address account) external nonReentrant {
        uint256 amt = owed[account];
        if (amt == 0) revert NothingOwed();
        owed[account] = 0;
        totalOwed -= amt;
        _transferOut(account, amt);
        emit Claimed(account, account, amt);
    }

    /// @notice The current holder of a berth chip sends the credit of its berth account to any address.
    function claimTo(address circuits, uint256 tokenId, address to) external nonReentrant {
        if (ICircuits(circuits).ownerOf(tokenId) != msg.sender) revert NotHolder();
        address account = OPENER.accountOf(circuits, tokenId);
        uint256 amt = owed[account];
        if (amt == 0) revert NothingOwed();
        owed[account] = 0;
        totalOwed -= amt;
        _transferOut(to, amt);
        emit Claimed(account, to, amt);
    }

    function vessel(uint256 vesselId) external view returns (VesselView memory r) {
        Vessel storage v = _vessel(vesselId);
        r = VesselView({
            owner: v.owner,
            name: v.name,
            imoHash: v.imoHash,
            shipDay: v.shipDay,
            thCode: v.thCode,
            created: v.created,
            lastTick: v.lastTick,
            chipState: v.chipState,
            reserveLocked: v.reserveLocked,
            reserveFree: v.reserveFree,
            running: v.running,
            requiredAboard: v.requiredAboard,
            unpaidDays: v.unpaidDays,
            aboard: v.aboard,
            berthCount: uint32(_b[vesselId].length),
            logCount: uint32(_log[vesselId].length),
            abandoned: v.abandoned,
            drift: v.drift,
            surplusOk: v.surplusOk,
            driftSince: v.driftSince
        });
    }

    function berth(uint256 vesselId, uint32 i) external view returns (Berth memory) {
        return _berth(vesselId, i);
    }

    function log(uint256 vesselId, uint256 start, uint256 n) external view returns (LogEntry[] memory out) {
        LogEntry[] storage l = _log[vesselId];
        if (start >= l.length) return new LogEntry[](0);
        uint256 end = start + n > l.length ? l.length : start + n;
        out = new LogEntry[](end - start);
        for (uint256 i = start; i < end; i++) out[i - start] = l[i];
    }
}
