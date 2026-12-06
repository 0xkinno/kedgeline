import { parseEther, zeroHash, encodeFunctionData, type Hex } from 'viem';
import { pub, test, impersonate } from '../lib/chain';
import { findUsdtHolder } from '../lib/usdt';
import { tapeOut } from '../lib/tapeout';
import { XLAYER } from '../../src/chain/addresses';
import { circuitsAbi, registryAbi, accountAbi, erc20Abi, openerAbi } from '../../src/chain/abis';
import { compileBerth } from '../../src/chips/berth';
import { compileFlare } from '../../src/chips/flare';
const p = pub(); const t = test();
const owner = '0x1111111111111111111111111111111111111111' as const;
const sailor = '0x2222222222222222222222222222222222222222' as const;
const stranger = '0x3333333333333333333333333333333333333333' as const;
for (const a of [owner, sailor, stranger]) await t.setBalance({ address: a, value: parseEther('5') });
const w = await impersonate(owner); const cpu = XLAYER.hubProcessor212;
const berth = await tapeOut(p, w, cpu, compileBerth(), () => {});
const impl = '0xac4f791353ee9f06e2c50ae4c34680d28ea52a57' as const;
const acct = await p.readContract({ address: XLAYER.opener, abi: openerAbi, functionName: 'accountOf', args: [cpu, berth.id] });
const whale = await findUsdtHolder(5_000_000n);
const wh = await impersonate(whale); await t.setBalance({ address: whale, value: parseEther('1') });
await p.waitForTransactionReceipt({ hash: await wh.writeContract({ address: XLAYER.usdt0, abi: erc20Abi, functionName: 'transfer', args: [acct, 3_000_000n] }) });
console.log('acct balance', await p.readContract({ address: XLAYER.usdt0, abi: erc20Abi, functionName: 'balanceOf', args: [acct] }));
await p.waitForTransactionReceipt({ hash: await w.writeContract({ address: cpu, abi: circuitsAbi, functionName: 'safeTransferFrom', args: [owner, sailor, berth.id] }) });
const sw = await impersonate(sailor);
await p.waitForTransactionReceipt({ hash: await sw.writeContract({ address: XLAYER.erc6551Registry, abi: registryAbi, functionName: 'createAccount', args: [impl, zeroHash, 196n, cpu, berth.id] }) });
console.log('owner() of account', await p.readContract({ address: acct, abi: accountAbi, functionName: 'owner' }));
const data = encodeFunctionData({ abi: erc20Abi, functionName: 'transfer', args: [stranger, 1_000_000n] });
for (const [who, label] of [[sailor, 'holder'], [stranger, 'stranger']] as const) {
  try { const r = await p.simulateContract({ account: who, address: acct, abi: accountAbi, functionName: 'execute', args: [XLAYER.usdt0, 0n, data, 0] }); console.log(label, 'simulate ok', r.result); }
  catch (e) { console.log(label, 'simulate error:', String((e as Error).message).split('\n').slice(0, 6).join(' | ')); }
}
// call the token directly from the account address (impersonate account) to see token behaviour
const aw = await impersonate(acct); await t.setBalance({ address: acct, value: parseEther('1') });
try { const r = await p.simulateContract({ account: acct, address: XLAYER.usdt0, abi: erc20Abi, functionName: 'transfer', args: [stranger, 1_000_000n] }); console.log('direct token transfer from acct simulate ok', r.result); }
catch (e) { console.log('direct token transfer error:', String((e as Error).message).split('\n').slice(0, 6).join(' | ')); }
void aw;
// beat()
const flare = await tapeOut(p, w, cpu, compileFlare(), () => {});
for (const sel of ['beat(address,uint256,bytes)', 'beat(uint256,bytes)']) console.log(sel);
try { await p.simulateContract({ account: owner, address: cpu, abi: circuitsAbi, functionName: 'beat', args: [cpu, flare.id, '0x05'] }); } catch (e) { console.log('beat err', String((e as Error).message).split('\n').slice(0, 8).join(' | ')); }
const raw = await p.call({ account: owner, to: cpu, data: ('0x1fc0021d' + cpu.slice(2).padStart(64, '0') + flare.id.toString(16).padStart(64, '0') + (96).toString(16).padStart(64, '0') + '1'.padStart(64, '0') + '05'.padEnd(64, '0')) as Hex }).catch((e) => ({ data: 'ERR ' + e.details }));
console.log('raw beat', raw);
