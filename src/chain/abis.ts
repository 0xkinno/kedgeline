import { parseAbi } from 'viem';
export const factoryAbi = parseAbi([
  'function isCPU(address) view returns (bool)',
  'function cpuCount() view returns (uint256)',
  'function cpuAt(uint256) view returns (address)',
  'function deployFee() view returns (uint256)',
  'function bem() view returns (address)',
  'function isSealed() view returns (bool)',
  'function createCPU(string name, string symbol, string story, uint256 transistorSupply, uint256 mintPrice) payable returns (address transistors, address circuits)',
]);
export const circuitsAbi = parseAbi([
  'function circuitInfo(uint256 id) view returns (uint32 nIn, uint32 nOut, uint32 nState, uint32 gateCount)',
  'function netlist(uint256 id) view returns (bytes)',
  'function eval(uint256 id, bytes inputs) view returns (bytes)',
  'function step(uint256 id, bytes state, bytes inputs) view returns (bytes newState, bytes outputs)',
  'function beat(address cpu, uint256 id, bytes inputs) returns (bytes)',
  'function tapeout(bytes nl, uint32 nIn, uint32 nOut) payable returns (uint256 id)',
  'function TAPEOUT_FEE() view returns (uint256)',
  'function nextId() view returns (uint256)',
  'function transistors() view returns (address)',
  'function ownerOf(uint256) view returns (address)',
  'function safeTransferFrom(address from, address to, uint256 id)',
  'function safeTransferFrom(address from, address to, uint256 id, bytes data)',
  'function transferFrom(address from, address to, uint256 id)',
  'function name() view returns (string)',
]);
export const transistorsAbi = parseAbi([
  'function mint(uint256 id, uint256 amount) payable',
  'function mintPrice() view returns (uint256)',
  'function protocolFee() view returns (uint256)',
  'function balanceOf(address, uint256) view returns (uint256)',
]);
export const openerAbi = parseAbi([
  'function FEE() view returns (uint256)',
  'function open(address circuits, uint256 tokenId) payable',
  'function accountOf(address circuits, uint256 tokenId) view returns (address)',
  'function isOpened(address circuits, uint256 tokenId) view returns (bool)',
]);
export const registryAbi = parseAbi([
  'function createAccount(address implementation, bytes32 salt, uint256 chainId, address tokenContract, uint256 tokenId) returns (address)',
  'function account(address implementation, bytes32 salt, uint256 chainId, address tokenContract, uint256 tokenId) view returns (address)',
]);
export const accountAbi = parseAbi([
  'function execute(address to, uint256 value, bytes data, uint8 operation) payable returns (bytes)',
  'function owner() view returns (address)',
  'function token() view returns (uint256 chainId, address tokenContract, uint256 tokenId)',
  'function state() view returns (uint256)',
]);
export const hubAbi = parseAbi([
  'function send(address circuits, uint256 tokenId, bytes32 to, bytes32 ref, bytes payload) returns (uint256)',
  'function endpointOf(address container) view returns (bytes32)',
  'function accountOf(address circuits, uint256 tokenId) view returns (address)',
  'function inboxCount(bytes32 to) view returns (uint256)',
  'function inboxAt(bytes32 to, uint256 i) view returns ((address from, uint56 blockNumber, uint40 timestamp, bytes32 digest))',
  'function keyFor(address circuits, uint256 tokenId) view returns ((address container, bytes32 endpoint, bool opened, address current, uint8 suite, uint16 keyIndex, bytes32 key, bool usable, uint32 version, uint64 chains))',
]);
export const erc20Abi = parseAbi([
  'function balanceOf(address) view returns (uint256)',
  'function transfer(address,uint256) returns (bool)',
  'function transferFrom(address,address,uint256) returns (bool)',
  'function approve(address,uint256) returns (bool)',
  'function allowance(address,address) view returns (uint256)',
  'function decimals() view returns (uint8)',
]);
export const multicallAbi = parseAbi([
  'struct Call3 { address target; bool allowFailure; bytes callData; }',
  'struct Result { bool success; bytes returnData; }',
  'function aggregate3(Call3[] calls) payable returns (Result[] returnData)',
]);
