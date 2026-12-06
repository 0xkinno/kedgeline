// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Base} from "./KedgelineChest.t.sol";
import {KedgelineBase} from "./../src/KedgelineBase.sol";

/// @dev Money conservation under random sequences of owner, keeper and crew actions, and crew money never decreasing.
contract FuzzTest is Base {
    bytes32 constant TESTIMONY_T = keccak256("Testimony(uint256 vesselId,uint8 kind,uint32 day,uint32 berthIndex)");
    uint256 vid;
    uint256 accountedBase;

    function _sum() internal view returns (uint256 s) {
        for (uint256 id = 1; id <= chest.vesselCount(); id++) {
            s += chest.vessel(id).reserveLocked + chest.vessel(id).reserveFree + chest.vessel(id).running;
        }
        s += chest.totalOwed();
    }

    function _step(uint256 r) internal {
        uint256 a = r % 8;
        uint256 amt = 1 + (uint256(keccak256(abi.encode(r, "amt"))) % 20_000_000);
        if (a == 0) { _days(1 + (r >> 8) % 7); crew.settle(vid, 10); }
        else if (a == 1) { token.mint(owner, amt); vm.startPrank(owner); token.approve(address(chest), amt); try chest.fundRunning(vid, amt) {} catch {} vm.stopPrank(); }
        else if (a == 2) { uint256 t = amt + (amt * 50) / 10_000; token.mint(owner, t); vm.startPrank(owner); token.approve(address(chest), t); try chest.lockReserve(vid, amt) {} catch {} vm.stopPrank(); }
        else if (a == 3) { vm.prank(owner); try chest.withdrawSurplus(vid, amt) {} catch {} }
        else if (a == 4) { _days(1); crew.settle(vid, 10); }
        else if (a == 5) { _days(30); crew.settle(vid, 30); }
        else if (a == 6) { // testimony by two of three
            uint32 day = uint32((block.timestamp - chest.vessel(vid).created) / SHIP_DAY);
            KedgelineBase.BerthSig[] memory s = new KedgelineBase.BerthSig[](2);
            for (uint32 i; i < 2; i++) s[i] = KedgelineBase.BerthSig(i, _sign(pks[i], keccak256(abi.encode(TESTIMONY_T, vid, uint8(1), day, i))));
            try crew.testify(vid, 1, day, s) {} catch {}
        } else { chest.checkChip(vid); }
    }

    function testFuzz_conservation(uint256 seed, uint8 th) public {
        th = th % 8;
        vid = _fleet(th, 3);
        if (seed % 50 > 0) _fund(vid, (seed % 50) * 3 * (MONTHLY / 30));
        uint256[3] memory last;
        for (uint32 i; i < 3; i++) last[i] = _bal(vid, i);
        for (uint256 k; k < 24; k++) {
            _step(uint256(keccak256(abi.encode(seed, k))));
            assertEq(token.balanceOf(address(chest)), _sum(), "chest balance equals every counter plus credits");
            for (uint32 i; i < 3; i++) {
                uint256 b = _bal(vid, i);
                assertGe(b, last[i], "crew money never decreases");
                last[i] = b;
            }
        }
    }

    function testFuzz_noInputClearsTheLatch(uint256 seed) public {
        vid = _fleet(7, 3); // code 7 = 1 day
        _days(1);
        crew.settle(vid, 5);
        assertTrue(chest.vessel(vid).abandoned);
        for (uint256 k; k < 20; k++) {
            _step(uint256(keccak256(abi.encode(seed, k))));
            assertTrue(chest.vessel(vid).abandoned, "latch stays lit");
        }
    }
}
