// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Base} from "./KedgelineChest.t.sol";
import {KedgelineBase} from "../src/KedgelineBase.sol";
import {KedgelineChest} from "../src/KedgelineChest.sol";
import {MockCircuits} from "./mocks/Mocks.sol";

contract FlowsTest is Base {
    bytes32 constant TESTIMONY_T = keccak256("Testimony(uint256 vesselId,uint8 kind,uint32 day,uint32 berthIndex)");
    bytes32 constant REPAT_T = keccak256("Repatriation(uint256 vesselId,uint32 berthIndex)");
    bytes32 constant REPAT_C = keccak256("RepatriationConfirm(uint256 vesselId,uint32 berthIndex)");
    bytes32 constant SIGNOFF_T = keccak256("SignOff(uint256 vesselId,uint32 berthIndex)");

    function _refuse(uint8 code) internal { vm.expectRevert(abi.encodeWithSelector(KedgelineBase.SignOnRefused.selector, code)); }

    // ───────── sign-on: every Gangway refusal ─────────
    function test_signOn_refusals() public {
        uint256 vid = _vessel(0);
        uint32 b0 = _berth(vid, MONTHLY, FARE, 90);
        // 1: no reserve
        KedgelineBase.Articles memory a = _articles(vid, b0, sailors[0], MONTHLY, FARE, 90);
        bytes memory sig = _articlesSig(pks[0], a);
        _refuse(1);
        chest.signOn(vid, b0, a, sig);
        _lock(vid, 2 * SHARE);
        // 2: terms mismatch (fare differs from the berth's)
        KedgelineBase.Articles memory bad = _articles(vid, b0, sailors[0], MONTHLY, FARE + 1, 90);
        _refuse(2);
        chest.signOn(vid, b0, bad, _articlesSig(pks[0], bad));
        // 6: signature from someone else
        _refuse(6);
        chest.signOn(vid, b0, a, _articlesSig(pks[1], a));
        // ok
        chest.signOn(vid, b0, a, sig);
        assertEq(cpu.ownerOf(chest.berth(vid, b0).tokenId), sailors[0]);
        assertEq(chest.vessel(vid).aboard, 1);
        // 4: berth already taken
        _refuse(4);
        chest.signOn(vid, b0, a, sig);
        // 5: term over 330 days
        uint32 b1 = _berth(vid, MONTHLY, FARE, 331);
        KedgelineBase.Articles memory long_ = _articles(vid, b1, sailors[1], MONTHLY, FARE, 331);
        _refuse(5);
        chest.signOn(vid, b1, long_, _articlesSig(pks[1], long_));
    }

    function test_signOn_reserveMustCoverEveryBerthAboard() public {
        uint256 vid = _vessel(0);
        uint32 b0 = _berth(vid, MONTHLY, FARE, 90);
        uint32 b1 = _berth(vid, MONTHLY, FARE, 90);
        _lock(vid, SHARE); // covers one berth only
        _signOn(vid, b0, 0, 90);
        KedgelineBase.Articles memory a = _articles(vid, b1, sailors[1], MONTHLY, FARE, 90);
        _refuse(1);
        chest.signOn(vid, b1, a, _articlesSig(pks[1], a));
        _lock(vid, SHARE);
        chest.signOn(vid, b1, a, _articlesSig(pks[1], a));
        assertEq(chest.vessel(vid).aboard, 2);
    }

    function test_berthIntake_rules() public {
        uint256 vid = _vessel(0);
        vm.startPrank(owner);
        uint256 t1 = cpu.mint(owner);
        vm.expectRevert(KedgelineBase.WageNotDivisibleBy30.selector);
        cpu.safeTransferFrom(owner, address(chest), t1, abi.encode(vid, uint128(100), FARE, uint32(90), bytes32(0)));
        vm.stopPrank();
        // not the vessel owner
        address stranger = makeAddr("stranger");
        vm.startPrank(owner);
        cpu.transferFrom(owner, stranger, t1);
        vm.stopPrank();
        vm.prank(stranger);
        vm.expectRevert(KedgelineBase.NotVesselOwner.selector);
        cpu.safeTransferFrom(stranger, address(chest), t1, abi.encode(vid, MONTHLY, FARE, uint32(90), bytes32(0)));
        // a processor the factory does not know
        MockCircuitsAlt alt = new MockCircuitsAlt();
        uint256 t2 = alt.mint(owner);
        vm.prank(owner);
        vm.expectRevert(KedgelineBase.NotACircuit.selector);
        alt.safeTransferFrom(owner, address(chest), t2, abi.encode(vid, MONTHLY, FARE, uint32(90), bytes32(0)));
    }

    // ───────── daily wages, arrears, warning, light ─────────
    function test_dailyPay_andArrearsCleared() public {
        uint256 vid = _fleet(0, 2);
        _fund(vid, 10 * 2 * (MONTHLY / 30));
        _days(1);
        assertEq(crew.settle(vid, 5), 1);
        assertEq(_bal(vid, 0), MONTHLY / 30);
        assertEq(_bal(vid, 1), MONTHLY / 30);
        assertEq(chest.vessel(vid).unpaidDays, 0);
        // run dry: three unpaid days, then fund and clear arrears with today's wage
        _days(4);
        crew.settle(vid, 10); // 4 days: 3 paid (running 10 days of wage covers 10 days: all paid)
        assertEq(_bal(vid, 0), 5 * (MONTHLY / 30));
        _days(10);
        crew.settle(vid, 10);
        // 10 days passed; funds covered 5 more days, then 5 unpaid
        assertEq(chest.vessel(vid).unpaidDays, 5);
        assertEq(chest.berth(vid, 0).arrears, 5 * (MONTHLY / 30));
        _fund(vid, 20 * 2 * (MONTHLY / 30));
        _days(1);
        crew.settle(vid, 1);
        assertEq(chest.berth(vid, 0).arrears, 0, "arrears cleared");
        assertEq(chest.vessel(vid).unpaidDays, 0);
    }

    function test_warnOnce_thenLightOnce_releaseToBerthAccounts() public {
        uint256 vid = _fleet(0, 3); // no running funds: every day unpaid, threshold 60, warn at 30
        uint256 locked = 3 * SHARE;
        assertEq(chest.vessel(vid).reserveLocked, locked);
        _days(29);
        crew.settle(vid, 30);
        assertEq(hub.sentCount(), 0, "no warning before half the threshold");
        _days(1);
        crew.settle(vid, 30);
        assertEq(hub.sentCount(), 3, "one warning per crew member");
        _days(5);
        crew.settle(vid, 30);
        assertEq(hub.sentCount(), 3, "warned once per streak");
        _days(30);
        uint256 before0 = _bal(vid, 0);
        assertEq(before0, 0);
        crew.settle(vid, 30);
        assertTrue(chest.vessel(vid).abandoned, "lit at day 60");
        assertEq(chest.vessel(vid).unpaidDays, 60);
        assertEq(_bal(vid, 0), SHARE, "whole reserve share, no cut");
        assertEq(_bal(vid, 1), SHARE);
        assertEq(_bal(vid, 2), SHARE);
        assertEq(hub.sentCount(), 6, "release notices: 3 more");
        assertEq(token.balanceOf(address(chest)), 0);
        // released once: later settles do nothing
        _days(10);
        assertEq(crew.settle(vid, 30), 0);
        assertEq(_bal(vid, 0), SHARE);
        // berth status released, counters zero
        assertEq(chest.berth(vid, 0).status, 4);
        assertEq(chest.vessel(vid).reserveLocked, 0);
    }

    function test_litOnDay60_notBefore() public {
        uint256 vid = _fleet(0, 1);
        _days(59);
        crew.settle(vid, 30);
        assertFalse(chest.vessel(vid).abandoned);
        _days(1);
        crew.settle(vid, 30);
        assertTrue(chest.vessel(vid).abandoned);
    }

    function test_strictThreshold_threeDays() public {
        uint256 vid = _fleet(6, 1);
        _days(2);
        crew.settle(vid, 30);
        assertFalse(chest.vessel(vid).abandoned);
        _days(1);
        crew.settle(vid, 30);
        assertTrue(chest.vessel(vid).abandoned);
        assertEq(_bal(vid, 0), SHARE);
    }

    function test_noThresholdLooserThanSixtyDays() public {
        vm.startPrank(owner);
        for (uint8 c = 8; c < 16; c++) {
            vm.expectRevert(abi.encodeWithSelector(KedgelineBase.BadThreshold.selector, c));
            chest.registerVessel("MV Loose", bytes32(0), SHIP_DAY, c);
        }
        vm.expectRevert(abi.encodeWithSelector(KedgelineBase.BadThreshold.selector, uint8(255)));
        chest.registerVessel("MV Loose", bytes32(0), SHIP_DAY, 255);
        vm.stopPrank();
        // every code the contract accepts is at most 60 ship days, checked against the chip model
        for (uint8 code; code < 8; code++) {
            uint8 st;
            uint256 lit;
            for (uint256 d = 1; d <= 70; d++) {
                (uint8 ns, uint8 out) = cpu.flare(st, uint8(5 | (code << 5)));
                st = ns;
                if ((out >> 3) & 1 == 1) { lit = d; break; }
            }
            assertTrue(lit >= 1 && lit <= 60, "threshold within the Convention");
        }
    }

    function test_latchSurvivesACure() public {
        uint256 vid = _fleet(6, 1);
        _days(3);
        crew.settle(vid, 30);
        assertTrue(chest.vessel(vid).abandoned);
        // the owner tries to cure: fund, lock more, withdraw, settle
        token.mint(owner, 1_000_000_000);
        vm.startPrank(owner);
        token.approve(address(chest), type(uint256).max);
        vm.expectRevert(KedgelineBase.Abandoned.selector);
        chest.fundRunning(vid, 1_000_000_000);
        vm.expectRevert(KedgelineBase.Abandoned.selector);
        chest.lockReserve(vid, 1_000_000);
        vm.expectRevert(KedgelineBase.SurplusForbidden.selector);
        chest.withdrawSurplus(vid, 1);
        vm.stopPrank();
        _days(5);
        assertEq(crew.settle(vid, 30), 0);
        assertTrue(chest.vessel(vid).abandoned);
        // a berth can no longer be added to the lit vessel
        vm.startPrank(owner);
        uint256 tid = cpu.mint(owner);
        vm.expectRevert(KedgelineBase.Abandoned.selector);
        cpu.safeTransferFrom(owner, address(chest), tid, abi.encode(vid, MONTHLY, FARE, uint32(90), bytes32(0)));
        vm.stopPrank();
    }

    // ───────── testimony ─────────
    function _testimonySigs(uint256 vid, uint8 kind, uint32 day, uint256[] memory who, uint32[] memory idx) internal view returns (KedgelineBase.BerthSig[] memory s) {
        s = new KedgelineBase.BerthSig[](who.length);
        for (uint256 i; i < who.length; i++) {
            s[i] = KedgelineBase.BerthSig(idx[i], _sign(pks[who[i]], keccak256(abi.encode(TESTIMONY_T, vid, kind, day, idx[i]))));
        }
    }

    function _today(uint256 vid) internal view returns (uint32) { return uint32((block.timestamp - chest.vessel(vid).created) / SHIP_DAY); }

    function test_testimony_quorum() public {
        uint256 vid = _fleet(0, 3);
        _fund(vid, 100 * 3 * (MONTHLY / 30));
        _days(2);
        crew.settle(vid, 5);
        uint32 day = _today(vid);
        uint256[] memory w1 = new uint256[](1);
        uint32[] memory i1 = new uint32[](1);
        w1[0] = 0; i1[0] = 0;
        vm.expectRevert(abi.encodeWithSelector(KedgelineBase.TestimonyQuorum.selector, uint32(1), uint32(2)));
        crew.testify(vid, 1, day, _testimonySigs(vid, 1, day, w1, i1));
        // duplicate signer counted once and refused
        uint256[] memory wd = new uint256[](2);
        uint32[] memory id2 = new uint32[](2);
        wd[0] = 0; wd[1] = 0; id2[0] = 0; id2[1] = 0;
        vm.expectRevert(abi.encodeWithSelector(KedgelineBase.TestimonyDuplicate.selector, uint32(0)));
        crew.testify(vid, 1, day, _testimonySigs(vid, 1, day, wd, id2));
        // signed by a non-holder
        uint256[] memory wn = new uint256[](2);
        uint32[] memory in2 = new uint32[](2);
        wn[0] = 0; wn[1] = 0; in2[0] = 0; in2[1] = 1; // second voice signed with sailor0's key for berth 1
        vm.expectRevert(abi.encodeWithSelector(KedgelineBase.TestimonyBadSignature.selector, uint32(1)));
        crew.testify(vid, 1, day, _testimonySigs(vid, 1, day, wn, in2));
        // 2 of 3 is accepted and lights the flare at once, although the owner is paying every day
        uint256[] memory w2 = new uint256[](2);
        uint32[] memory i2 = new uint32[](2);
        w2[0] = 0; w2[1] = 2; i2[0] = 0; i2[1] = 2;
        crew.testify(vid, 2, day, _testimonySigs(vid, 2, day, w2, i2));
        assertTrue(chest.vessel(vid).abandoned);
        assertEq(chest.vessel(vid).unpaidDays, 0, "lit by testimony with zero unpaid days");
        assertGe(_bal(vid, 1), SHARE, "berth that did not testify is protected too");
    }

    function test_testimony_badKindAndStale() public {
        uint256 vid = _fleet(0, 1);
        uint256[] memory w = new uint256[](1);
        uint32[] memory i = new uint32[](1);
        w[0] = 0; i[0] = 0;
        KedgelineBase.BerthSig[] memory s = _testimonySigs(vid, 9, 0, w, i);
        vm.expectRevert(KedgelineBase.BadKind.selector);
        crew.testify(vid, 9, 0, s);
        _days(40);
        s = _testimonySigs(vid, 1, 0, w, i);
        vm.expectRevert(KedgelineBase.TestimonyStale.selector);
        crew.testify(vid, 1, 0, s);
    }

    // ───────── repatriation ─────────
    function test_repatriation_ignored_lights() public {
        uint256 vid = _fleet(0, 2);
        _fund(vid, 100 * 2 * (MONTHLY / 30));
        bytes memory sig = _sign(pks[0], keccak256(abi.encode(REPAT_T, vid, uint32(0))));
        crew.requestRepatriation(vid, 0, sig);
        _days(13);
        vm.expectRevert(KedgelineBase.RepatNotPending.selector);
        crew.pokeRepatriation(vid);
        _days(1);
        crew.pokeRepatriation(vid);
        assertTrue(chest.vessel(vid).abandoned);
        assertGe(_bal(vid, 0), SHARE);
    }

    function test_repatriation_confirmed_doesNotLight() public {
        uint256 vid = _fleet(0, 1);
        _fund(vid, 100 * (MONTHLY / 30));
        vm.expectRevert(KedgelineBase.BadSignature.selector);
        crew.requestRepatriation(vid, 0, _sign(pks[1], keccak256(abi.encode(REPAT_T, vid, uint32(0)))));
        crew.requestRepatriation(vid, 0, _sign(pks[0], keccak256(abi.encode(REPAT_T, vid, uint32(0)))));
        bytes memory conf = _sign(pks[0], keccak256(abi.encode(REPAT_C, vid, uint32(0))));
        vm.prank(makeAddr("stranger"));
        vm.expectRevert(KedgelineBase.NotVesselOwner.selector);
        crew.confirmRepatriation(vid, 0, conf);
        vm.prank(owner);
        crew.confirmRepatriation(vid, 0, conf);
        _days(20);
        crew.settle(vid, 30);
        assertFalse(chest.vessel(vid).abandoned);
    }

    // ───────── sign-off and surplus ─────────
    function test_signOff_unlocksReserve_andSurplusWithdraw() public {
        uint256 vid = _fleet(0, 1);
        _fund(vid, 100 * (MONTHLY / 30));
        bytes memory off = _sign(pks[0], keccak256(abi.encode(SIGNOFF_T, vid, uint32(0))));
        vm.expectRevert(KedgelineBase.TermNotEnded.selector);
        crew.signOff(vid, 0, off);
        _days(90);
        crew.settle(vid, 30);
        crew.settle(vid, 30);
        crew.settle(vid, 30);
        crew.signOff(vid, 0, off);
        assertEq(chest.vessel(vid).reserveFree, SHARE);
        assertEq(chest.vessel(vid).aboard, 0);
        uint256 balBefore = token.balanceOf(owner);
        vm.prank(owner);
        chest.withdrawSurplus(vid, SHARE);
        assertEq(token.balanceOf(owner) - balBefore, SHARE);
        // only the owner may withdraw
        vm.prank(makeAddr("stranger"));
        vm.expectRevert(KedgelineBase.NotVesselOwner.selector);
        chest.withdrawSurplus(vid, 1);
    }

    function test_withdraw_refusedWhileInArrears_orBelowFloor() public {
        uint256 vid = _fleet(0, 1);
        _lock(vid, 5_000_000); // reserve above what the crew require
        _fund(vid, 3 * (MONTHLY / 30));
        // excess reserve may leave; the reserve the crew require may not
        vm.prank(owner);
        chest.withdrawSurplus(vid, 5_000_000);
        vm.prank(owner);
        vm.expectRevert(KedgelineBase.NothingToWithdraw.selector);
        chest.withdrawSurplus(vid, 3 * (MONTHLY / 30)); // only 2 of the 3 funded days are spare
        _days(4);
        crew.settle(vid, 30); // 3 paid, 1 unpaid
        assertEq(chest.vessel(vid).unpaidDays, 1);
        vm.prank(owner);
        vm.expectRevert(KedgelineBase.SurplusForbidden.selector);
        chest.withdrawSurplus(vid, 1);
    }

    // ───────── chip drift ─────────
    function test_drift_freezesOwner_thenCrewReleases() public {
        uint256 vid = _fleet(0, 2);
        _lock(vid, 1_000_000);
        cpu.setNetlist(flareId, hex"deadbeef"); // the processor's evaluation changed
        assertEq(crew.settle(vid, 5), 0);
        assertTrue(chest.vessel(vid).drift);
        vm.prank(owner);
        vm.expectRevert(KedgelineBase.Drifted.selector);
        chest.withdrawSurplus(vid, 1);
        vm.expectRevert(KedgelineBase.DriftGraceNotElapsed.selector);
        crew.releaseOnDrift(vid);
        _days(30);
        crew.releaseOnDrift(vid);
        assertTrue(chest.vessel(vid).abandoned);
        assertGe(_bal(vid, 0), SHARE);
        assertGe(_bal(vid, 1), SHARE);
        assertEq(token.balanceOf(address(chest)), 0);
    }

    function test_drift_canaryMismatchAlsoFreezes() public {
        uint256 vid = _fleet(0, 1);
        cpu.setChips(flareId, gangwayId);
        // same netlist bytes, different behaviour: the canary beat catches it
        MockCircuitsBad bad = new MockCircuitsBad();
        // deploy a second chest pinned to the bad processor
        KedgelineBase.Pins memory p = chest.pins();
        p.flareCpu = address(bad);
        uint256 fid = bad.mint(owner);
        bad.setNetlist(fid, FLARE_NL);
        bad.setChips(fid, 0);
        p.flareId = fid;
        factory.set(address(bad), true);
        KedgelineChest c2 = new KedgelineChest(p);
        vm.prank(owner);
        uint256 v2 = c2.registerVessel("MV Canary", bytes32(0), SHIP_DAY, 0);
        assertFalse(c2.checkChip(v2));
        assertTrue(c2.vessel(v2).drift);
        vid;
    }

    // ───────── push failure ─────────
    function test_frozenAccount_creditsOwed_thenClaim() public {
        uint256 vid = _fleet(6, 1);
        address acct = chest.berth(vid, 0).account;
        token.freeze(acct, true);
        _days(3);
        crew.settle(vid, 30);
        assertTrue(chest.vessel(vid).abandoned, "a failed push never blocks the release");
        assertEq(token.balanceOf(acct), 0);
        assertEq(chest.owed(acct), SHARE);
        assertEq(chest.totalOwed(), SHARE);
        vm.expectRevert(KedgelineBase.PullFailed.selector);
        chest.claim(acct);
        token.freeze(acct, false);
        chest.claim(acct);
        assertEq(token.balanceOf(acct), SHARE);
        assertEq(chest.owed(acct), 0);
    }

    function test_claimTo_byHolderOnly() public {
        uint256 vid = _fleet(6, 1);
        address acct = chest.berth(vid, 0).account;
        token.freeze(acct, true);
        _days(3);
        crew.settle(vid, 30);
        uint256 tid = chest.berth(vid, 0).tokenId;
        vm.expectRevert(KedgelineBase.NotHolder.selector);
        chest.claimTo(address(cpu), tid, makeAddr("thief"));
        address dest = makeAddr("family");
        vm.prank(sailors[0]);
        chest.claimTo(address(cpu), tid, dest);
        assertEq(token.balanceOf(dest), SHARE);
    }

    function test_noticeFailure_neverBlocksMoney() public {
        hub.setFailing(true);
        uint256 vid = _fleet(6, 2);
        _days(3);
        crew.settle(vid, 30);
        assertTrue(chest.vessel(vid).abandoned);
        assertEq(_bal(vid, 0), SHARE);
        assertEq(chest.noticesFailed(), 4); // warn x2 and release x2
        assertEq(chest.noticesSent(), 0);
    }

    // ───────── fees and funding forms ─────────
    function test_feeComesFromOwner_notFromCrew() public {
        uint256 vid = _vessel(0);
        _berth(vid, MONTHLY, FARE, 90);
        _lock(vid, SHARE);
        assertEq(token.balanceOf(treasury), (SHARE * 50) / 10_000);
        assertEq(chest.vessel(vid).reserveLocked, SHARE, "full amount is reserve");
    }

    function test_authorizationForms() public {
        uint256 vid = _vessel(0);
        token.mint(owner, 100_000_000);
        uint256 fee = (10_000_000 * 50) / 10_000;
        vm.warp(1000);
        vm.prank(makeAddr("relayer"));
        chest.lockReserveWithAuthorization(vid, 10_000_000, owner, 0, 2000, bytes32(uint256(1)), 27, bytes32(0), bytes32(0));
        assertEq(chest.vessel(vid).reserveLocked, 10_000_000);
        assertEq(token.balanceOf(treasury), fee);
        chest.fundRunningWithAuthorization(vid, 5_000_000, owner, 0, 2000, bytes32(uint256(2)), 27, bytes32(0), bytes32(0));
        assertEq(chest.vessel(vid).running, 5_000_000);
        vm.expectRevert(bytes("used"));
        chest.fundRunningWithAuthorization(vid, 5_000_000, owner, 0, 2000, bytes32(uint256(2)), 27, bytes32(0), bytes32(0));
    }

    function test_registerVessel_guards() public {
        vm.startPrank(owner);
        vm.expectRevert(KedgelineBase.BadShipDay.selector);
        chest.registerVessel("MV Fast", bytes32(0), 19, 0);
        vm.expectRevert(KedgelineBase.BadShipDay.selector);
        chest.registerVessel("MV Slow", bytes32(0), 86_401, 0);
        vm.expectRevert(KedgelineBase.BadName.selector);
        chest.registerVessel('MV "Quote"', bytes32(0), 100, 0);
        vm.expectRevert(KedgelineBase.BadName.selector);
        chest.registerVessel("", bytes32(0), 100, 0);
        vm.stopPrank();
    }

    function test_previewSettle_matchesSettle() public {
        uint256 vid = _fleet(6, 1);
        _days(1);
        (uint32 due, bool paid, uint8 outs) = chest.previewSettle(vid);
        assertEq(due, 1);
        assertFalse(paid);
        assertEq(outs & 2, 2, "ACCRUE");
        _days(2);
        (due,, outs) = chest.previewSettle(vid);
        assertEq(due, 3);
        crew.settle(vid, 1);
        assertEq(chest.vessel(vid).unpaidDays, 1);
    }

    function test_log_hasCompactEntries() public {
        uint256 vid = _fleet(0, 1);
        KedgelineBase.LogEntry[] memory l = chest.log(vid, 0, 20);
        assertGe(l.length, 4);
        assertEq(l[0].kind, 1);
    }
}

contract MockCircuitsAlt is MockCircuits {}

contract MockCircuitsBad is MockCircuits {
    function step(uint256, bytes calldata, bytes calldata) external pure override returns (bytes memory, bytes memory) {
        return (hex"01", hex"00"); // wrong canary answer
    }
}
