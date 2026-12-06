// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {IDeWebHub} from "../../src/interfaces/ITapeOut.sol";

/// @dev USD₮0 stand-in: 6 decimals, EIP-3009 receiveWithAuthorization (nonce and window checked, signature stubbed), freezable addresses.
contract MockUSDT0 {
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    mapping(address => bool) public frozen;
    mapping(address => mapping(bytes32 => bool)) public used;

    function mint(address to, uint256 amt) external { balanceOf[to] += amt; }
    function freeze(address a, bool f) external { frozen[a] = f; }
    function approve(address s, uint256 a) external returns (bool) { allowance[msg.sender][s] = a; return true; }

    function transfer(address to, uint256 a) external returns (bool) { _move(msg.sender, to, a); return true; }

    function transferFrom(address from, address to, uint256 a) external returns (bool) {
        uint256 al = allowance[from][msg.sender];
        require(al >= a, "allowance");
        if (al != type(uint256).max) allowance[from][msg.sender] = al - a;
        _move(from, to, a);
        return true;
    }

    function receiveWithAuthorization(address from, address to, uint256 value, uint256 validAfter, uint256 validBefore, bytes32 nonce, uint8 v, bytes32, bytes32) external {
        require(to == msg.sender, "caller must be payee");
        require(block.timestamp > validAfter && block.timestamp < validBefore, "window");
        require(!used[from][nonce], "used");
        require(v == 27, "bad sig");
        used[from][nonce] = true;
        _move(from, to, value);
    }

    function _move(address from, address to, uint256 a) internal {
        require(!frozen[from] && !frozen[to], "frozen");
        require(balanceOf[from] >= a, "balance");
        balanceOf[from] -= a;
        balanceOf[to] += a;
    }
}

/// @dev One mock processor: ERC-721 circuits, the Flare chip and the Gangway chip as plain-code models of the taped-out logic.
contract MockCircuits is ERC721 {
    uint256 public nextId;
    mapping(uint256 => bytes) public nl;
    uint256 public flareId;
    uint256 public gangwayId;
    uint256 public stepCalls;

    constructor() ERC721("Mock", "MCK") {}

    function mint(address to) external returns (uint256 id) { id = ++nextId; _mint(to, id); }
    function setNetlist(uint256 id, bytes calldata b) external { nl[id] = b; }
    function setChips(uint256 f, uint256 g) external { flareId = f; gangwayId = g; }
    function netlist(uint256 id) external view returns (bytes memory) { return nl[id]; }
    function circuitInfo(uint256) external pure returns (uint32, uint32, uint32, uint32) { return (8, 6, 7, 303); }

    function step(uint256 id, bytes calldata state, bytes calldata inputs) external view virtual returns (bytes memory, bytes memory) {
        require(id == flareId, "not flare");
        (uint8 ns, uint8 out) = flare(state.length > 0 ? uint8(state[0]) : 0, inputs.length > 0 ? uint8(inputs[0]) : 0);
        return (abi.encodePacked(bytes1(ns)), abi.encodePacked(bytes1(out)));
    }

    function eval(uint256 id, bytes calldata inputs) external view returns (bytes memory) {
        require(id == gangwayId, "not gangway");
        return abi.encodePacked(bytes1(gangway(inputs.length > 0 ? uint8(inputs[0]) : 0)));
    }

    function flare(uint8 state, uint8 input) public pure returns (uint8 ns, uint8 out) {
        uint8[8] memory TH = [60, 45, 30, 21, 14, 7, 3, 1];
        uint8[8] memory HALF = [30, 23, 15, 11, 7, 4, 2, 1];
        uint8 tick = input & 1;
        uint8 paid = (input >> 1) & 1;
        uint8 aboard = (input >> 2) & 1;
        uint8 test = (input >> 3) & 1;
        uint8 repat = (input >> 4) & 1;
        uint8 code = (input >> 5) & 7;
        uint8 c = state & 63;
        uint8 a = (state >> 6) & 1;
        uint8 live = tick & aboard & (1 - a);
        uint8 inc = c + 1 > 63 ? 63 : c + 1;
        uint8 nextC = live == 1 ? (paid == 1 ? 0 : inc) : c;
        uint8 lightDays = live & (1 - paid) & (inc >= TH[code] ? 1 : 0);
        uint8 newA = a | lightDays | (aboard & (1 - a) & test) | (aboard & (1 - a) & repat);
        out = (live & paid) | ((live & (1 - paid)) << 1) | (newA << 2) | ((newA & (1 - a)) << 3)
            | ((live & (1 - paid) & (inc >= HALF[code] ? 1 : 0)) << 4) | ((1 - newA) & (nextC == 0 ? 1 : 0)) << 5;
        ns = nextC | (newA << 6);
    }

    function gangway(uint8 input) public pure returns (uint8) {
        uint8 r = input & 1;
        uint8 t = (input >> 1) & 1;
        uint8 a = (input >> 2) & 1;
        uint8 f = (input >> 3) & 1;
        uint8 m = (input >> 4) & 1;
        uint8 s = (input >> 5) & 1;
        uint8 code;
        if (r == 0) code = 1;
        else if (t == 0) code = 2;
        else if (a == 1) code = 3;
        else if (f == 0) code = 4;
        else if (m == 0) code = 5;
        else if (s == 0) code = 6;
        return (code == 0 ? 1 : 0) | (code << 1);
    }
}

contract MockFactory {
    mapping(address => bool) public isCPU;
    function set(address a, bool v) external { isCPU[a] = v; }
}

contract MockOpener {
    function accountOf(address circuits, uint256 id) external pure returns (address) { return address(uint160(uint256(keccak256(abi.encode(circuits, id))))); }
    function isOpened(address, uint256) external pure returns (bool) { return true; }
}

contract MockHub {
    struct Sent { address from; bytes32 to; bytes32 ref; bytes payload; }
    Sent[] public sent;
    bool public failing;
    mapping(bytes32 => uint256) public inboxCount;

    function setFailing(bool f) external { failing = f; }
    function sentCount() external view returns (uint256) { return sent.length; }
    function lastPayload() external view returns (bytes memory) { return sent[sent.length - 1].payload; }

    function send(address, uint256, bytes32 to, bytes32 ref, bytes calldata payload) external returns (uint256) {
        require(!failing, "hub down");
        sent.push(Sent(msg.sender, to, ref, payload));
        return inboxCount[to]++;
    }
}
