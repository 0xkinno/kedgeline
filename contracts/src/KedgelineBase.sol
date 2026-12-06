// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {SignatureChecker} from "@openzeppelin/contracts/utils/cryptography/SignatureChecker.sol";

import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";
import {ICircuits, ITapeOutFactory, IOpener, IDeWebHub, IUSDT0} from "./interfaces/ITapeOut.sol";

/// @title KedgelineBase
/// @notice Shared storage, constants, events, errors and helpers of the wage chest and its crew module.
abstract contract KedgelineBase is ReentrancyGuard, EIP712 {
    // ───────────────────────────── pinned parts ─────────────────────────────
    struct Pins {
        address factory;
        address hub;
        address opener;
        address token;
        address flareCpu;
        uint256 flareId;
        bytes32 flareHash;
        bytes4 canary; // state, input, expected new state, expected outputs
        address gangwayCpu;
        uint256 gangwayId;
        bytes32 gangwayHash;
        address harbourCircuits;
        uint256 harbourId;
        uint16 feeBps;
        address treasury;
    }

    ITapeOutFactory internal immutable FACTORY;
    IDeWebHub internal immutable HUB;
    IOpener internal immutable OPENER;
    IUSDT0 internal immutable TOKEN;
    address internal immutable FLARE_CPU;
    uint256 internal immutable FLARE_ID;
    bytes32 internal immutable FLARE_HASH;
    bytes1 internal immutable CANARY_STATE;
    bytes1 internal immutable CANARY_IN;
    bytes1 internal immutable CANARY_NS;
    bytes1 internal immutable CANARY_OUT;
    address internal immutable GANGWAY_CPU;
    uint256 internal immutable GANGWAY_ID;
    bytes32 internal immutable GANGWAY_HASH;
    address internal immutable HARBOUR_CIRCUITS;
    uint256 internal immutable HARBOUR_ID;
    uint16 internal immutable FEE_BPS;
    address internal immutable TREASURY;

    // ───────────────────────────── constants ─────────────────────────────
    uint8 internal constant MAX_BERTHS = 64;
    uint32 internal constant MAX_TERM_DAYS = 330; // 11 months of 30 days, enforced by the Gangway chip
    uint32 internal constant REPAT_LIMIT_DAYS = 14;
    uint32 internal constant DRIFT_GRACE_DAYS = 30;
    uint32 internal constant MAX_SETTLE_DAYS = 30;
    uint256 internal constant RESERVE_MONTHS = 4;
    uint256 internal constant NOTICE_GAS = 600_000;

    // flare outputs
    uint8 internal constant O_PAY_DAY = 1;
    uint8 internal constant O_ACCRUE = 2;
    uint8 internal constant O_ABANDONED = 4;
    uint8 internal constant O_RELEASE = 8;
    uint8 internal constant O_WARN = 16;
    uint8 internal constant O_SURPLUS_OK = 32;

    // log kinds
    uint8 internal constant K_REGISTERED = 1;
    uint8 internal constant K_BERTH_ADDED = 2;
    uint8 internal constant K_RESERVE_LOCKED = 3;
    uint8 internal constant K_RUNNING_FUNDED = 4;
    uint8 internal constant K_SIGNED_ON = 5;
    uint8 internal constant K_DAY_PAID = 6;
    uint8 internal constant K_DAY_UNPAID = 7;
    uint8 internal constant K_WARNED = 8;
    uint8 internal constant K_LIT = 9;
    uint8 internal constant K_RELEASED = 10;
    uint8 internal constant K_TESTIMONY = 11;
    uint8 internal constant K_REPAT_REQUESTED = 12;
    uint8 internal constant K_REPAT_CONFIRMED = 13;
    uint8 internal constant K_SIGNED_OFF = 14;
    uint8 internal constant K_WITHDRAWN = 15;
    uint8 internal constant K_DRIFT = 16;

    // berth status
    uint8 internal constant S_HELD = 1;
    uint8 internal constant S_ABOARD = 2;
    uint8 internal constant S_SIGNED_OFF = 3;
    uint8 internal constant S_RELEASED = 4;

    // ───────────────────────────── EIP-712 ─────────────────────────────
    bytes32 internal constant ARTICLES_TYPEHASH =
        keccak256("Articles(uint256 vesselId,uint32 berthIndex,address crew,uint128 monthlyWage,uint128 fare,uint32 termDays,bytes32 termsHash)");
    bytes32 internal constant TESTIMONY_TYPEHASH = keccak256("Testimony(uint256 vesselId,uint8 kind,uint32 day,uint32 berthIndex)");
    bytes32 internal constant REPAT_TYPEHASH = keccak256("Repatriation(uint256 vesselId,uint32 berthIndex)");
    bytes32 internal constant REPAT_CONFIRM_TYPEHASH = keccak256("RepatriationConfirm(uint256 vesselId,uint32 berthIndex)");
    bytes32 internal constant SIGNOFF_TYPEHASH = keccak256("SignOff(uint256 vesselId,uint32 berthIndex)");

    struct Articles {
        uint256 vesselId;
        uint32 berthIndex;
        address crew;
        uint128 monthlyWage;
        uint128 fare;
        uint32 termDays;
        bytes32 termsHash;
    }

    struct BerthSig {
        uint32 berthIndex;
        bytes sig;
    }

    // ───────────────────────────── storage ─────────────────────────────
    struct Vessel {
        address owner;
        uint32 shipDay; // seconds
        uint8 thCode;
        bool surplusOk;
        bool abandoned;
        bool drift;
        bool warned;
        uint40 created;
        uint40 lastTick;
        uint40 driftSince;
        bytes1 chipState;
        uint32 unpaidDays;
        uint32 aboard;
        uint256 reserveLocked;
        uint256 reserveFree;
        uint256 running;
        uint256 requiredAboard;
        bytes32 imoHash;
        string name;
    }

    struct Berth {
        address circuits;
        uint256 tokenId;
        address account;
        address crew;
        uint128 monthlyWage;
        uint128 dayWage;
        uint128 fare;
        uint128 arrears;
        uint40 signedOn;
        uint40 termEnd;
        uint32 termDays;
        uint32 paidDays;
        uint8 status;
        bool repatConfirmed;
        uint40 repatReqAt;
        uint40 repatDue;
        bytes32 termsHash;
    }

    struct LogEntry {
        uint40 ts;
        uint8 kind;
        uint32 berth;
        uint64 amount;
    }

    uint256 public vesselCount;
    mapping(uint256 => Vessel) internal _v;
    mapping(uint256 => Berth[]) internal _b;
    mapping(uint256 => LogEntry[]) internal _log;
    /// @notice Credit for a berth account whose push payment failed (for example a frozen address).
    mapping(address => uint256) public owed;
    uint256 public totalOwed;
    uint256 public noticesSent;
    uint256 public noticesFailed;

    // ───────────────────────────── events ─────────────────────────────
    event VesselRegistered(uint256 indexed vesselId, address indexed owner, string name, uint32 shipDay, uint8 thCode);
    event BerthAdded(uint256 indexed vesselId, uint32 indexed berthIndex, address circuits, uint256 tokenId, address account, uint128 monthlyWage, uint128 fare);
    event ReserveLocked(uint256 indexed vesselId, address indexed from, uint256 amount, uint256 fee);
    event RunningFunded(uint256 indexed vesselId, address indexed from, uint256 amount);
    event SignedOn(uint256 indexed vesselId, uint32 indexed berthIndex, address indexed crew);
    event DayPaid(uint256 indexed vesselId, uint256 amount, uint32 berthsPaid);
    event DayUnpaid(uint256 indexed vesselId, uint32 unpaidDays);
    event Warned(uint256 indexed vesselId, uint32 unpaidDays);
    event FlareLit(uint256 indexed vesselId, uint32 unpaidDays, uint8 cause); // 1 days, 2 testimony, 3 repatriation, 4 drift
    event Released(uint256 indexed vesselId, uint256 total, uint32 berths);
    event Testimony(uint256 indexed vesselId, uint8 kind, uint32 day, uint32 voices);
    event RepatriationRequested(uint256 indexed vesselId, uint32 indexed berthIndex, uint40 dueAt);
    event RepatriationConfirmed(uint256 indexed vesselId, uint32 indexed berthIndex);
    event SignedOff(uint256 indexed vesselId, uint32 indexed berthIndex);
    event SurplusWithdrawn(uint256 indexed vesselId, uint256 amount);
    event ChipDrift(uint256 indexed vesselId);
    event Paid(address indexed account, uint256 amount, bool pushed);
    event Claimed(address indexed account, address indexed to, uint256 amount);
    event NoticeSent(uint256 indexed vesselId, uint32 indexed berthIndex, bool ok);

    // ───────────────────────────── errors ─────────────────────────────
    error NotVesselOwner();
    error UnknownVessel();
    error UnknownBerth();
    error BadShipDay();
    error BadThreshold(uint8 code); // a code above 7 would be a rule looser than the Convention
    error BadName();
    error BadBerth();
    error WageNotDivisibleBy30();
    error NotACircuit();
    error TooManyBerths();
    error Abandoned();
    error Drifted();
    error GangwayDrift();
    error SignOnRefused(uint8 code);
    error ChipShape();
    error ZeroAmount();
    error PullFailed();
    error TestimonyQuorum(uint32 have, uint32 need);
    error TestimonyBadSignature(uint32 berthIndex);
    error TestimonyDuplicate(uint32 berthIndex);
    error TestimonyStale();
    error BadKind();
    error RepatPending();
    error RepatNotPending();
    error BadSignature();
    error NotAboard();
    error TermNotEnded();
    error ArrearsOutstanding();
    error SurplusForbidden();
    error NothingToWithdraw();
    error DriftGraceNotElapsed();
    error NotDrifted();
    error NotHolder();
    error NothingOwed();
    error UnexpectedToken();
    error FeeTooHigh();

    constructor(Pins memory p) EIP712("Kedgeline", "1") {
        if (p.feeBps > 100) revert FeeTooHigh();
        FACTORY = ITapeOutFactory(p.factory);
        HUB = IDeWebHub(p.hub);
        OPENER = IOpener(p.opener);
        TOKEN = IUSDT0(p.token);
        FLARE_CPU = p.flareCpu;
        FLARE_ID = p.flareId;
        FLARE_HASH = p.flareHash;
        CANARY_STATE = p.canary[0];
        CANARY_IN = p.canary[1];
        CANARY_NS = p.canary[2];
        CANARY_OUT = p.canary[3];
        GANGWAY_CPU = p.gangwayCpu;
        GANGWAY_ID = p.gangwayId;
        GANGWAY_HASH = p.gangwayHash;
        HARBOUR_CIRCUITS = p.harbourCircuits;
        HARBOUR_ID = p.harbourId;
        FEE_BPS = p.feeBps;
        TREASURY = p.treasury;
    }

    // ───────────────────────────── helpers ─────────────────────────────

    function _checkChip(uint256 vesselId, Vessel storage v) internal returns (bool ok) {
        if (v.drift) return false;
        bool same = keccak256(ICircuits(FLARE_CPU).netlist(FLARE_ID)) == FLARE_HASH;
        if (same) {
            (bytes memory ns, bytes memory o) = ICircuits(FLARE_CPU).step(FLARE_ID, abi.encodePacked(CANARY_STATE), abi.encodePacked(CANARY_IN));
            same = ns.length == 1 && o.length == 1 && ns[0] == CANARY_NS && o[0] == CANARY_OUT;
        }
        if (!same) {
            v.drift = true;
            v.driftSince = uint40(block.timestamp);
            _push(vesselId, K_DRIFT, 0, 0);
            emit ChipDrift(vesselId);
        }
        return same;
    }

    function _inputs(uint256 vesselId, Vessel storage v, bool tick, bool paid, bool testimony) internal view returns (uint8 inp) {
        inp = (tick ? 1 : 0) | (paid ? 2 : 0) | (v.aboard > 0 ? 4 : 0) | (testimony ? 8 : 0) | (_repatOverdue(vesselId) ? 16 : 0) | uint8(v.thCode << 5);
    }

    function _repatOverdue(uint256 vesselId) internal view returns (bool) {
        Berth[] storage bs = _b[vesselId];
        for (uint256 i; i < bs.length; i++) {
            Berth storage b = bs[i];
            if (b.status == S_ABOARD && b.repatReqAt != 0 && !b.repatConfirmed && block.timestamp >= b.repatDue) return true;
        }
        return false;
    }

    function _funded(uint256 vesselId, Vessel storage v) internal view returns (bool) {
        return v.running >= _arrearsSum(vesselId) + _dayWageSum(vesselId);
    }

    function _arrearsSum(uint256 vesselId) internal view returns (uint256 s) {
        Berth[] storage bs = _b[vesselId];
        for (uint256 i; i < bs.length; i++) if (bs[i].status == S_ABOARD) s += bs[i].arrears;
    }

    function _dayWageSum(uint256 vesselId) internal view returns (uint256 s) {
        Berth[] storage bs = _b[vesselId];
        for (uint256 i; i < bs.length; i++) if (bs[i].status == S_ABOARD) s += bs[i].dayWage;
    }

    function _required(Berth storage b) internal view returns (uint256) {
        return RESERVE_MONTHS * uint256(b.monthlyWage) + b.fare;
    }

    function _payBerth(address account, uint256 amount) internal {
        if (amount == 0) return;
        bool ok = _tryTransfer(account, amount);
        if (!ok) {
            owed[account] += amount;
            totalOwed += amount;
        }
        emit Paid(account, amount, ok);
    }

    function _tryTransfer(address to, uint256 amount) internal returns (bool) {
        (bool ok, bytes memory ret) = address(TOKEN).call(abi.encodeWithSelector(IUSDT0.transfer.selector, to, amount));
        return ok && (ret.length == 0 || abi.decode(ret, (bool)));
    }

    function _transferOut(address to, uint256 amount) internal {
        if (!_tryTransfer(to, amount)) revert PullFailed();
    }

    /// @dev Owner and treasury payments are pushed; a failure reverts the call, because those are not crew money.
    function _pushOut(address to, uint256 amount) internal {
        _transferOut(to, amount);
    }

    function _pull(address from, uint256 amount) internal {
        (bool ok, bytes memory ret) = address(TOKEN).call(abi.encodeWithSelector(IUSDT0.transferFrom.selector, from, address(this), amount));
        if (!(ok && (ret.length == 0 || abi.decode(ret, (bool))))) revert PullFailed();
    }

    function _endpoint(address account) internal pure returns (bytes32) {
        return bytes32((uint256(196) << 160) | uint256(uint160(account))); // TAP-10 section 12.1
    }

    function _push(uint256 vesselId, uint8 kind, uint32 berthIdx, uint64 amount) internal {
        _log[vesselId].push(LogEntry({ts: uint40(block.timestamp), kind: kind, berth: berthIdx, amount: amount}));
    }

    function _vessel(uint256 vesselId) internal view returns (Vessel storage v) {
        v = _v[vesselId];
        if (v.owner == address(0)) revert UnknownVessel();
    }

    function _berth(uint256 vesselId, uint32 i) internal view returns (Berth storage) {
        if (i >= _b[vesselId].length) revert UnknownBerth();
        return _b[vesselId][i];
    }
}
