// One mainnet allotment: the holder of a berth chip opens the berth account (Opener.open) and moves its USD₮0 to his own wallet (execute transfer).
// Default prints the berths and the exact cost from live reads. `--live` sends and needs KEDGELINE_GO=yes. `--berth=<vesselKey>:<index>` picks one.
import { readFileSync, writeFileSync } from 'node:fs';
import { encodeFunctionData, formatEther, formatUnits, type Hex } from 'viem';
import { context } from './lib/env';
import { write } from './lib/chest';
import { XLAYER, type Addr } from '../src/chain/addresses';
import { circuitsAbi, openerAbi, erc20Abi } from '../src/chain/abis';

const args = process.argv.slice(2);
const live = args.includes('--live');
const pick = args.find((a) => a.startsWith('--berth='))?.split('=')[1];
const ctx = await context(live ? 'live' : 'fork', live ? process.env.XLAYER_RPC ?? 'https://xlayer.drpc.org' : 'https://xlayer.drpc.org');
const dep = JSON.parse(readFileSync('deployments/xlayer.json', 'utf8'));
const cpu = XLAYER.hubProcessor212 as Addr;
const accountAbi = [{ type: 'function', name: 'execute', stateMutability: 'payable', inputs: [{ name: 'to', type: 'address' }, { name: 'value', type: 'uint256' }, { name: 'data', type: 'bytes' }, { name: 'operation', type: 'uint8' }], outputs: [{ type: 'bytes' }] }] as const;
const wallets = new Map<string, 'CREW_A' | 'CREW_B'>([[ctx.keys.CREW_A.address.toLowerCase(), 'CREW_A'], [ctx.keys.CREW_B.address.toLowerCase(), 'CREW_B']]);
const [openFee, execFee] = await Promise.all([
  ctx.p.readContract({ address: XLAYER.opener as Addr, abi: openerAbi, functionName: 'FEE' }) as Promise<bigint>,
  ctx.p.readContract({ address: cpu, abi: circuitsAbi, functionName: 'TAPEOUT_FEE' }) as Promise<bigint>,
]);
const rows: any[] = [];
for (const v of dep.vessels) for (const b of v.berths) {
  const id = BigInt(b.circuitId);
  const [bal, opened, holder] = await Promise.all([
    ctx.p.readContract({ address: XLAYER.usdt0 as Addr, abi: erc20Abi, functionName: 'balanceOf', args: [b.account] }) as Promise<bigint>,
    ctx.p.readContract({ address: XLAYER.opener as Addr, abi: openerAbi, functionName: 'isOpened', args: [cpu, id] }) as Promise<boolean>,
    ctx.p.readContract({ address: cpu, abi: circuitsAbi, functionName: 'ownerOf', args: [id] }).catch(() => '0x') as Promise<string>,
  ]);
  rows.push({ vessel: v.key, index: b.index, circuit: id, account: b.account, bal, opened, holder, team: wallets.get(holder.toLowerCase()) });
}
for (const r of rows) if (r.bal > 0n) console.log(`${r.vessel}:${r.index} circuit ${r.circuit} account ${r.account} holds ${formatUnits(r.bal, 6)} USD₮0, ${r.opened ? 'open' : 'not open'}, holder ${r.holder}${r.team ? ' (' + r.team + ')' : ''}`);
const target = rows.find((r) => `${r.vessel}:${r.index}` === pick) ?? rows.find((r) => r.team && r.bal > 0n);
if (!target) { console.log('no berth held by a team crew wallet holds USD₮0'); process.exit(0); }
const cost = (target.opened ? 0n : openFee) + execFee;
console.log(`\nChosen ${target.vessel}:${target.index}. Cost: ${target.opened ? 'account already open' : `open ${formatEther(openFee)} OKB`} + protocol fee ${formatEther(execFee)} OKB = ${formatEther(cost)} OKB plus gas of a few millionths. Moves ${formatUnits(target.bal, 6)} USD₮0 to ${target.holder}.`);
const w = target.team === 'CREW_A' ? ctx.crewA : ctx.crewB;
console.log(`${target.team} OKB balance ${formatEther(await ctx.p.getBalance({ address: w.account!.address }))}`);
if (!live) process.exit(0);
const rec: any = { vessel: target.vessel, berth: target.index, circuit: target.circuit.toString(), account: target.account, to: target.holder, amount: formatUnits(target.bal, 6), costOkb: formatEther(cost) };
if (!target.opened) { const o = await write(ctx, w, { address: XLAYER.opener as Addr, abi: openerAbi, functionName: 'open', args: [cpu, target.circuit], value: openFee }); rec.openTx = o.hash; rec.openBlock = o.block.toString(); console.log('opened', o.hash, o.status); }
const data = encodeFunctionData({ abi: erc20Abi, functionName: 'transfer', args: [target.holder, target.bal] });
const x = await write(ctx, w, { address: target.account, abi: accountAbi, functionName: 'execute', args: [XLAYER.usdt0, 0n, data, 0], value: execFee });
rec.transferTx = x.hash; rec.transferBlock = x.block.toString(); rec.at = new Date().toISOString();
console.log('transferred', x.hash, x.status);
writeFileSync('data/allotment-xlayer.json', JSON.stringify(rec, null, 2) + '\n');
