// Probe: what does a holder need to move USD₮0 out of a berth account? Runs on the fork only.
import { encodeFunctionData, formatEther } from 'viem';
import { context } from '../lib/env';
import { XLAYER } from '../../src/chain/addresses';
import { accountAbi, openerAbi, erc20Abi } from '../../src/chain/abis';
import { loadDeployment, vesselOf } from '../lib/voyage';
const ctx = await context('fork');
const dep = loadDeployment(ctx);
const b = vesselOf(dep, 'tern1').berths[0];
const cpu = XLAYER.hubProcessor212 as `0x${string}`;
const bal = await ctx.p.readContract({ address: XLAYER.usdt0, abi: erc20Abi, functionName: 'balanceOf', args: [b.account] });
console.log('account', b.account, 'balance', bal, 'opened', await ctx.p.readContract({ address: XLAYER.opener, abi: openerAbi, functionName: 'isOpened', args: [cpu, BigInt(b.circuitId)] }));
const data = encodeFunctionData({ abi: erc20Abi, functionName: 'transfer', args: [ctx.keys.CREW_A.address, bal as bigint] });
const sim = async (label: string, value?: bigint) => { try { await ctx.p.simulateContract({ account: ctx.keys.CREW_A.address, address: b.account, abi: accountAbi, functionName: 'execute', args: [XLAYER.usdt0, 0n, data, 0], value }); console.log(label, 'OK'); } catch (e: any) { console.log(label, 'revert', e?.cause?.data?.errorName, e?.cause?.data?.args, String(e.shortMessage).slice(0, 160)); } };
await sim('execute, no value');
const fee = await ctx.p.readContract({ address: XLAYER.opener, abi: openerAbi, functionName: 'FEE' });
console.log('opener fee', formatEther(fee as bigint));
const oh = await ctx.crewA.writeContract({ address: XLAYER.opener, abi: openerAbi, functionName: 'open', args: [cpu, BigInt(b.circuitId)], value: fee as bigint } as never);
await ctx.p.waitForTransactionReceipt({ hash: oh });
console.log('opened now', await ctx.p.readContract({ address: XLAYER.opener, abi: openerAbi, functionName: 'isOpened', args: [cpu, BigInt(b.circuitId)] }));
for (const v of [undefined, 1n, 1_000n, 1_000_000_000_000n, 100_000_000_000_000n]) await sim(`execute value ${v ?? 0}`, v);
try { await ctx.p.call({ account: ctx.keys.CREW_A.address, to: b.account, data: encodeFunctionData({ abi: accountAbi, functionName: 'execute', args: [XLAYER.usdt0, 0n, data, 0] }) }); } catch (e: any) { console.log('raw', e?.cause?.data ?? e?.data ?? String(e.message).slice(0, 300)); }
