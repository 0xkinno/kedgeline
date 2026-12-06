// Probes 1 (execute), 2 (contract send, done in forge), 3 (beat state), 6 (USD₮0 features), 7 (CPU[41] #6 pin order).
import { parseEther, zeroHash, encodeFunctionData, toFunctionSelector, getAddress, hexToBytes, type Hex } from 'viem';
import { pub, test, impersonate } from '../lib/chain';
import { findUsdtHolder } from '../lib/usdt';
import { tapeOut } from '../lib/tapeout';
import { XLAYER } from '../../src/chain/addresses';
import { circuitsAbi, registryAbi, accountAbi, erc20Abi, openerAbi } from '../../src/chain/abis';
import { compileBerth } from '../../src/chips/berth';
import { compileFlare } from '../../src/chips/flare';
import { decode, fromHex, toHex } from '../../src/core/tap02';

const p = pub(); const t = test(); const up = pub('https://rpc.xlayer.tech');
const out: Record<string, unknown> = {};
const owner = '0x1111111111111111111111111111111111111111' as const;
const sailor = '0x2222222222222222222222222222222222222222' as const;
const stranger = '0x3333333333333333333333333333333333333333' as const;
for (const a of [owner, sailor, stranger]) await t.setBalance({ address: a, value: parseEther('5') });
const w = await impersonate(owner);
const cpu = XLAYER.hubProcessor212;

// --- Probe 1: berth circuit, container created for gas only, USD₮0 in, holder executes transfer out
const berth = await tapeOut(p, w, cpu, compileBerth(), () => {});
const impl = '0xac4f791353ee9f06e2c50ae4c34680d28ea52a57' as const;
const acct = await p.readContract({ address: XLAYER.opener, abi: openerAbi, functionName: 'accountOf', args: [cpu, berth.id] });
const whale = await findUsdtHolder(5_000_000n);
const wh = await impersonate(whale); await t.setBalance({ address: whale, value: parseEther('1') });
await p.waitForTransactionReceipt({ hash: await wh.writeContract({ address: XLAYER.usdt0, abi: erc20Abi, functionName: 'transfer', args: [acct, 3_000_000n] }) });
out.p1_fundedBeforeDeploy = (await p.readContract({ address: XLAYER.usdt0, abi: erc20Abi, functionName: 'balanceOf', args: [acct] })).toString();
// hand the NFT to the sailor, then create the account (gas only) and execute
await p.waitForTransactionReceipt({ hash: await w.writeContract({ address: cpu, abi: circuitsAbi, functionName: 'safeTransferFrom', args: [owner, sailor, berth.id] }) });
const sw = await impersonate(sailor);
const cr = await sw.writeContract({ address: XLAYER.erc6551Registry, abi: registryAbi, functionName: 'createAccount', args: [impl, zeroHash, 196n, cpu, berth.id] });
out.p1_createAccountGas = (await p.waitForTransactionReceipt({ hash: cr })).gasUsed.toString();
const data = encodeFunctionData({ abi: erc20Abi, functionName: 'transfer', args: [stranger, 1_000_000n] });
const ex = await sw.writeContract({ address: acct, abi: accountAbi, functionName: 'execute', args: [XLAYER.usdt0, 0n, data, 0] });
const exr = await p.waitForTransactionReceipt({ hash: ex });
out.p1_executeStatus = exr.status; out.p1_executeGas = exr.gasUsed.toString();
out.p1_strangerGot = (await p.readContract({ address: XLAYER.usdt0, abi: erc20Abi, functionName: 'balanceOf', args: [stranger] })).toString();
const xw = await impersonate(stranger);
try { await xw.writeContract({ address: acct, abi: accountAbi, functionName: 'execute', args: [XLAYER.usdt0, 0n, data, 0], gas: 300000n }); out.p1_nonHolderExecute = 'SUCCEEDED (bad)'; }
catch (e) { out.p1_nonHolderExecute = 'reverted: ' + String((e as Error).message).split('\n')[0].slice(0, 80); }

// --- Probe 3: beat() on-chain state
const flare = await tapeOut(p, w, cpu, compileFlare(), () => {});
out.flareCircuitOnFork = flare.id.toString();
const input = '0x05' as Hex;
const sim = (from: `0x${string}`) => p.simulateContract({ account: from, address: cpu, abi: circuitsAbi, functionName: 'beat', args: [cpu, flare.id, input] }).then((r) => r.result).catch((e) => 'ERR ' + String(e.message).split('\n')[0].slice(0, 90));
out.p3_beat_callerA_first = await sim(owner);
out.p3_beat_callerB_first = await sim(sailor);
// persist one beat as owner and look again
const bh = await w.writeContract({ address: cpu, abi: circuitsAbi, functionName: 'beat', args: [cpu, flare.id, input] }).catch((e) => 'ERR ' + String(e.message).split('\n')[0].slice(0, 120));
out.p3_beat_tx = typeof bh === 'string' && bh.startsWith('0x') ? ((await p.waitForTransactionReceipt({ hash: bh as Hex })).status) : bh;
out.p3_beat_owner_after = await sim(owner);
out.p3_beat_other_after = await sim(sailor);

// --- Probe 6: USD₮0 features: look for selectors in the implementation bytecode
const slot = await up.getStorageAt({ address: XLAYER.usdt0, slot: '0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc' });
const implAddr = getAddress('0x' + (slot ?? '0x').slice(-40));
const code = (await up.getCode({ address: implAddr })) ?? '0x';
out.p6_usdt0_impl = implAddr; out.p6_codeBytes = code.length / 2 - 1;
const sels: Record<string, string> = {
  'transferWithAuthorization(address,address,uint256,uint256,uint256,bytes32,uint8,bytes32,bytes32)': '',
  'receiveWithAuthorization(address,address,uint256,uint256,uint256,bytes32,uint8,bytes32,bytes32)': '',
  'transferWithAuthorization(address,address,uint256,uint256,uint256,bytes32,bytes)': '',
  'receiveWithAuthorization(address,address,uint256,uint256,uint256,bytes32,bytes)': '',
  'isBlacklisted(address)': '', 'blacklist(address)': '', 'isBlocked(address)': '', 'permit(address,address,uint256,uint256,uint8,bytes32,bytes32)': '',
  'DOMAIN_SEPARATOR()': '', 'authorizationState(address,bytes32)': '', 'nonces(address)': '',
};
for (const k of Object.keys(sels)) { const s = toFunctionSelector(k); sels[k] = code.includes(s.slice(2)) ? 'present ' + s : 'absent'; }
out.p6_selectors = sels;

// --- Probe 7: CPU[41] #6 reference 8-bit adder
const circ41 = XLAYER.referenceProcessor41;
const info = await up.readContract({ address: circ41, abi: circuitsAbi, functionName: 'circuitInfo', args: [6n] });
out.p7_info = info.map(String);
const nl6 = await up.readContract({ address: circ41, abi: circuitsAbi, functionName: 'netlist', args: [6n] });
const recs = decode(fromHex(nl6));
out.p7_records = recs.length;
const ev = async (a: number, b: number, cin: number) => {
  // try the pin layout a[0..7], b[0..7], cin at the end (17 inputs)
  const bits = Array.from({ length: Number(info[0]) }, () => 0);
  for (let i = 0; i < 8; i++) { bits[i] = (a >> i) & 1; bits[8 + i] = (b >> i) & 1; }
  if (bits.length > 16) bits[16] = cin;
  const inputs = new Uint8Array(Math.ceil(bits.length / 8)); bits.forEach((v, i) => { if (v) inputs[i >> 3] |= 1 << (i & 7); });
  const r = await up.readContract({ address: circ41, abi: circuitsAbi, functionName: 'eval', args: [6n, toHex(inputs)] });
  return hexToBytes(r);
};
const samples: unknown[] = [];
for (const [a, b, c] of [[0, 0, 0], [1, 0, 0], [1, 1, 0], [255, 1, 0], [200, 100, 0], [7, 9, 1]] as const) samples.push({ a, b, cin: c, out: Array.from(await ev(a, b, c)) });
out.p7_samples = samples;

console.log(JSON.stringify(out, (_, v) => (typeof v === 'bigint' ? v.toString() : v), 2));
