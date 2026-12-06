// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test, console2} from "forge-std/Test.sol";
import {KedgelineChest} from "../src/KedgelineChest.sol";
import {KedgelineCrew} from "../src/KedgelineCrew.sol";
import {KedgelineBase} from "../src/KedgelineBase.sol";
import {ICircuits, IDeWebHub} from "../src/interfaces/ITapeOut.sol";

interface IProcessor {
    function tapeout(bytes calldata nl, uint32 nIn, uint32 nOut) external payable returns (uint256 id);
    function TAPEOUT_FEE() external view returns (uint256);
    function transistors() external view returns (address);
    function nextId() external view returns (uint256);
    function ownerOf(uint256) external view returns (address);
    function safeTransferFrom(address, address, uint256, bytes calldata) external;
    function safeTransferFrom(address, address, uint256) external;
}

interface ITransistors {
    function mint(uint256 id, uint256 amount) external payable;
    function mintPrice() external view returns (uint256);
    function protocolFee() external view returns (uint256);
}

interface IOpenerFee {
    function FEE() external view returns (uint256);
    function open(address circuits, uint256 tokenId) external payable;
}

interface IErc20 {
    function balanceOf(address) external view returns (uint256);
    function transfer(address, uint256) external returns (bool);
    function approve(address, uint256) external returns (bool);
}

/// @notice Full rehearsal against the real X Layer TapeOut contracts on a fork:
///         forge test --match-contract ForkTest --fork-url https://rpc.xlayer.tech -vv
contract ForkTest is Test {
    address constant FACTORY = 0x1f09DAeFA827f02CBb40967cc91b259763760761;
    address constant HUB = 0xe61A9C7213a6Aa616C246a2B569e555B417b25ee;
    address constant OPENER = 0x536adD8F30f03b69f6fbF29d425A816A0dC50106;
    address constant USDT0 = 0x779Ded0c9e1022225f8E0630b35a9b54bE713736;
    address constant CPU = 0xAa13ae45b0B2D52f210Ad7Ef12997113a0ebAF21; // hub-compatible processor #212

    address owner = makeAddr("owner");
    address treasury = makeAddr("treasury");
    KedgelineChest chest;
    KedgelineCrew crew;
    uint256 flareId;
    uint256 gangwayId;
    uint256 harbourId;
    bytes32 domainSep;
    uint256[24] pks;
    address[24] sailors;

    function _nl(string memory key) internal view returns (bytes memory) {
        return vm.parseJsonBytes(vm.readFile("../data/netlists.json"), string.concat(".", key, ".netlist"));
    }

    function _mintAndTape(bytes memory nl, uint32 nIn, uint32 nOut, uint256 nand, uint256 latch) internal returns (uint256 id) {
        ITransistors t = ITransistors(IProcessor(CPU).transistors());
        uint256 mp = t.mintPrice();
        uint256 pf = t.protocolFee();
        if (nand > 0) t.mint{value: nand * mp + pf}(0, nand);
        if (latch > 0) t.mint{value: latch * mp + pf}(1, latch);
        id = IProcessor(CPU).tapeout{value: IProcessor(CPU).TAPEOUT_FEE()}(nl, nIn, nOut);
    }

    function setUp() public {
        if (block.chainid != 196) return;
        vm.deal(owner, 100 ether);
        for (uint256 i; i < 24; i++) (sailors[i], pks[i]) = makeAddrAndKey(string.concat("sailor", vm.toString(i)));
        vm.startPrank(owner);
        flareId = _mintAndTape(_nl("flare"), 8, 6, 296, 7);
        gangwayId = _mintAndTape(_nl("gangway"), 6, 4, 43, 0);
        harbourId = _mintAndTape(_nl("berth"), 1, 1, 1, 0);
        IOpenerFee(OPENER).open{value: IOpenerFee(OPENER).FEE()}(CPU, harbourId);
        bytes32 flareHash = keccak256(ICircuits(CPU).netlist(flareId));
        assertEq(flareHash, keccak256(_nl("flare")), "flare read back");
        KedgelineBase.Pins memory p = KedgelineBase.Pins({
            factory: FACTORY,
            hub: HUB,
            opener: OPENER,
            token: USDT0,
            flareCpu: CPU,
            flareId: flareId,
            flareHash: flareHash,
            canary: bytes4(0x00050102),
            gangwayCpu: CPU,
            gangwayId: gangwayId,
            gangwayHash: keccak256(ICircuits(CPU).netlist(gangwayId)),
            harbourCircuits: CPU,
            harbourId: harbourId,
            feeBps: 50,
            treasury: treasury
        });
        chest = new KedgelineChest(p);
        crew = KedgelineCrew(address(chest));
        IProcessor(CPU).safeTransferFrom(owner, address(chest), harbourId);
        vm.stopPrank();
        (, string memory n, string memory v, uint256 cid, address vc,,) = chest.eip712Domain();
        domainSep = keccak256(abi.encode(keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"), keccak256(bytes(n)), keccak256(bytes(v)), cid, vc));
        deal(USDT0, owner, 100_000_000); // 100 USD₮0
    }

    function _sign(uint256 pk, bytes32 structHash) internal view returns (bytes memory) {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(pk, keccak256(abi.encodePacked("\x19\x01", domainSep, structHash)));
        return abi.encodePacked(r, s, v);
    }

    function _voyage(uint256 berths, uint8 th) internal returns (uint256 vid) {
        uint128 monthly = 300_000; // 0.30 USD₮0 per month, the public demo scale
        uint128 fare = 150_000;
        vm.startPrank(owner);
        vid = chest.registerVessel("MV Fork Rehearsal", bytes32(uint256(9876543)), 20, th);
        bytes32 th_ = keccak256("articles v1");
        for (uint256 i; i < berths; i++) {
            uint256 tid = _mintAndTape(_nl("berth"), 1, 1, 1, 0);
            IProcessor(CPU).safeTransferFrom(owner, address(chest), tid, abi.encode(vid, monthly, fare, uint32(60), th_));
        }
        uint256 reserve = berths * (4 * uint256(monthly) + fare);
        IErc20(USDT0).approve(address(chest), type(uint256).max);
        chest.lockReserve(vid, reserve);
        vm.stopPrank();
        for (uint256 i; i < berths; i++) {
            KedgelineBase.Articles memory a = KedgelineBase.Articles(vid, uint32(i), sailors[i], monthly, fare, 60, th_);
            bytes memory sig = _sign(pks[i], keccak256(abi.encode(keccak256("Articles(uint256 vesselId,uint32 berthIndex,address crew,uint128 monthlyWage,uint128 fare,uint32 termDays,bytes32 termsHash)"), a.vesselId, a.berthIndex, a.crew, a.monthlyWage, a.fare, a.termDays, a.termsHash)));
            chest.signOn(vid, uint32(i), a, sig);
        }
    }

    function test_voyageToTheLight_withRealChips() public {
        if (block.chainid != 196) { console2.log("skipped: not an X Layer fork"); return; }
        uint256 vid = _voyage(3, 6); // threshold code 6 = 3 days, 20-second ship days
        // the chip is the real Flare circuit: the preview runs step() on chain
        vm.warp(vm.getBlockTimestamp() + 20);
        (uint32 due, bool paid, uint8 outs) = chest.previewSettle(vid);
        assertEq(due, 1);
        assertFalse(paid);
        assertEq(outs & 2, 2, "ACCRUE from the real chip");
        // owner pays two days, then stops
        vm.prank(owner);
        chest.fundRunning(vid, 2 * 3 * 10_000);
        crew.settle(vid, 1);
        assertEq(IErc20(USDT0).balanceOf(chest.berth(vid, 0).account), 10_000, "day wage in the berth account");
        vm.warp(vm.getBlockTimestamp() + 20);
        crew.settle(vid, 1);
        for (uint256 d; d < 3; d++) {
            vm.warp(vm.getBlockTimestamp() + 20);
            crew.settle(vid, 1);
        }
        assertTrue(chest.vessel(vid).abandoned, "the real chip lit the latch");
        for (uint32 i; i < 3; i++) {
            address acct = chest.berth(vid, i).account;
            assertGe(IErc20(USDT0).balanceOf(acct), 4 * 300_000 + 150_000, "whole reserve in the berth account");
            bytes32 ep = bytes32((uint256(196) << 160) | uint256(uint160(acct)));
            assertEq(ep, IDeWebHub(HUB).endpointOf(acct), "endpoint formula matches the hub");
            uint256 n = IDeWebHub(HUB).inboxCount(ep);
            assertGe(n, 2, "warning and release notices landed in DeWebHub");
            IDeWebHub.Entry memory e = IDeWebHub(HUB).inboxAt(ep, n - 1);
            assertEq(e.from, IDeWebHub(HUB).endpointOf(acct) == ep ? e.from : address(0));
        }
        assertEq(chest.noticesFailed(), 0, "no notice failed against the real hub");
        // owner cannot withdraw or cure after the light
        vm.startPrank(owner);
        vm.expectRevert(KedgelineBase.SurplusForbidden.selector);
        chest.withdrawSurplus(vid, 1);
        vm.expectRevert(KedgelineBase.Abandoned.selector);
        chest.fundRunning(vid, 1);
        vm.stopPrank();
    }

    function _gas(uint256 berths) internal returns (uint256 g) {
        uint256 vid = _voyage(berths, 0);
        vm.warp(vm.getBlockTimestamp() + 20);
        uint256 before = gasleft();
        crew.settle(vid, 1);
        g = before - gasleft();
    }

    function test_gasPerSettle() public {
        if (block.chainid != 196) return;
        uint256 g1 = _gas(1);
        uint256 g8 = _gas(8);
        uint256 g24 = _gas(24);
        console2.log("settle gas, unpaid day: 1 berth", g1);
        console2.log("settle gas, unpaid day: 8 berths", g8);
        console2.log("settle gas, unpaid day: 24 berths", g24);
        assertLt(g24, 20_000_000);
    }

    function test_gangwayRefusesOnRealChip() public {
        if (block.chainid != 196) return;
        vm.startPrank(owner);
        uint256 vid = chest.registerVessel("MV Refusal", bytes32(0), 20, 0);
        uint256 tid = _mintAndTape(_nl("berth"), 1, 1, 1, 0);
        IProcessor(CPU).safeTransferFrom(owner, address(chest), tid, abi.encode(vid, uint128(300_000), uint128(150_000), uint32(60), bytes32(uint256(1))));
        vm.stopPrank();
        KedgelineBase.Articles memory a = KedgelineBase.Articles(vid, 0, sailors[0], 300_000, 150_000, 60, bytes32(uint256(1)));
        vm.expectRevert(abi.encodeWithSelector(KedgelineBase.SignOnRefused.selector, uint8(1)));
        chest.signOn(vid, 0, a, hex"00");
    }
}
