// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {KedgelineChest} from "../src/KedgelineChest.sol";
import {KedgelineCrew} from "../src/KedgelineCrew.sol";
import {KedgelineBase} from "../src/KedgelineBase.sol";
import {MockUSDT0, MockCircuits, MockFactory, MockOpener, MockHub} from "./mocks/Mocks.sol";

abstract contract Base is Test {
    uint32 constant SHIP_DAY = 100;
    uint128 constant MONTHLY = 3_000_000; // 3 USD₮0 (6 decimals), day wage 100,000
    uint128 constant FARE = 1_500_000;
    uint256 constant SHARE = 4 * uint256(MONTHLY) + FARE;

    MockUSDT0 token;
    MockCircuits cpu;
    MockFactory factory;
    MockOpener opener;
    MockHub hub;
    KedgelineChest chest;
    KedgelineCrew crew; // the chest's fallback entry points, typed with the module ABI
    address owner = makeAddr("owner");
    address treasury = makeAddr("treasury");
    uint256 flareId;
    uint256 gangwayId;
    uint256 harbourId;
    bytes constant FLARE_NL = hex"4b45444745464c415245";
    bytes constant GANG_NL = hex"4b4544474547414e47574159";

    bytes32 domainSep;
    uint256[3] pks;
    address[3] sailors;

    function setUp() public virtual {
        token = new MockUSDT0();
        cpu = new MockCircuits();
        factory = new MockFactory();
        opener = new MockOpener();
        hub = new MockHub();
        factory.set(address(cpu), true);
        vm.startPrank(owner);
        flareId = cpu.mint(owner);
        gangwayId = cpu.mint(owner);
        harbourId = cpu.mint(owner);
        vm.stopPrank();
        cpu.setNetlist(flareId, FLARE_NL);
        cpu.setNetlist(gangwayId, GANG_NL);
        cpu.setChips(flareId, gangwayId);
        KedgelineBase.Pins memory p = KedgelineBase.Pins({
            factory: address(factory),
            hub: address(hub),
            opener: address(opener),
            token: address(token),
            flareCpu: address(cpu),
            flareId: flareId,
            flareHash: keccak256(FLARE_NL),
            canary: bytes4(0x00050102),
            gangwayCpu: address(cpu),
            gangwayId: gangwayId,
            gangwayHash: keccak256(GANG_NL),
            harbourCircuits: address(cpu),
            harbourId: harbourId,
            feeBps: 50,
            treasury: treasury
        });
        chest = new KedgelineChest(p);
        crew = KedgelineCrew(address(chest));
        domainSep = _domainFromChest();
        vm.prank(owner);
        cpu.safeTransferFrom(owner, address(chest), harbourId);
        for (uint256 i; i < 3; i++) (sailors[i], pks[i]) = makeAddrAndKey(string.concat("sailor", vm.toString(i)));
    }

    // ── helpers ──
    function _vessel(uint8 th) internal returns (uint256 id) {
        vm.prank(owner);
        id = chest.registerVessel("MV Test", bytes32(uint256(9123456)), SHIP_DAY, th);
    }

    function _berth(uint256 vid, uint128 monthly, uint128 fare, uint32 termDays) internal returns (uint32 idx) {
        vm.startPrank(owner);
        uint256 tid = cpu.mint(owner);
        cpu.safeTransferFrom(owner, address(chest), tid, abi.encode(vid, monthly, fare, termDays, keccak256("articles v1")));
        vm.stopPrank();
        idx = chest.vessel(vid).berthCount - 1;
    }

    function _lock(uint256 vid, uint256 amount) internal {
        uint256 fee = (amount * 50) / 10_000;
        token.mint(owner, amount + fee);
        vm.startPrank(owner);
        token.approve(address(chest), amount + fee);
        chest.lockReserve(vid, amount);
        vm.stopPrank();
    }

    function _fund(uint256 vid, uint256 amount) internal {
        token.mint(owner, amount);
        vm.startPrank(owner);
        token.approve(address(chest), amount);
        chest.fundRunning(vid, amount);
        vm.stopPrank();
    }

    function _domain() internal view returns (bytes32) { return domainSep; }

    function _domainFromChest() internal view returns (bytes32) {
        (, string memory n, string memory v, uint256 cid, address vc,,) = chest.eip712Domain();
        return keccak256(abi.encode(keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"), keccak256(bytes(n)), keccak256(bytes(v)), cid, vc));
    }

    function _digest(bytes32 structHash) internal view returns (bytes32) {
        return keccak256(abi.encodePacked("\x19\x01", _domain(), structHash));
    }

    function _sign(uint256 pk, bytes32 structHash) internal view returns (bytes memory) {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(pk, _digest(structHash));
        return abi.encodePacked(r, s, v);
    }

    function _articles(uint256 vid, uint32 idx, address who, uint128 monthly, uint128 fare, uint32 termDays) internal pure returns (KedgelineBase.Articles memory a) {
        a = KedgelineBase.Articles(vid, idx, who, monthly, fare, termDays, keccak256("articles v1"));
    }

    function _articlesSig(uint256 pk, KedgelineBase.Articles memory a) internal view returns (bytes memory) {
        return _sign(pk, keccak256(abi.encode(keccak256("Articles(uint256 vesselId,uint32 berthIndex,address crew,uint128 monthlyWage,uint128 fare,uint32 termDays,bytes32 termsHash)"), a.vesselId, a.berthIndex, a.crew, a.monthlyWage, a.fare, a.termDays, a.termsHash)));
    }

    function _signOn(uint256 vid, uint32 idx, uint256 who, uint32 termDays) internal {
        KedgelineBase.Articles memory a = _articles(vid, idx, sailors[who], MONTHLY, FARE, termDays);
        chest.signOn(vid, idx, a, _articlesSig(pks[who], a));
    }

    function _fleet(uint8 th, uint256 n) internal returns (uint256 vid) {
        vid = _vessel(th);
        for (uint256 i; i < n; i++) _berth(vid, MONTHLY, FARE, 90);
        _lock(vid, n * SHARE);
        for (uint256 i; i < n; i++) _signOn(vid, uint32(i), i, 90);
    }

    function _days(uint256 n) internal { vm.warp(vm.getBlockTimestamp() + n * SHIP_DAY); }

    function _bal(uint256 vid, uint32 idx) internal view returns (uint256) { return token.balanceOf(chest.berth(vid, idx).account); }
}
