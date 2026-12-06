// Play a demo vessel from first ship day to the light, recording every transaction. `--fork` or `--live`.
import { writeFileSync, mkdirSync } from 'node:fs';
import { formatUnits } from 'viem';
import { context, jsonSafe, type Mode } from './lib/env';
import { write, chestAbi } from './lib/chest';
import { loadDeployment, vesselOf, waitUntil, decodeLogs, vesselView, berthView, inbox, noticeDigest, chainNow } from './lib/voyage';
import type { Addr } from '../src/chain/addresses';
import { erc20Abi } from '../src/chain/abis';
import { XLAYER } from '../src/chain/addresses';

const args = process.argv.slice(2);
const mode: Mode = args.includes('--live') ? 'live' : 'fork';
const key = args.find((a) => a.startsWith('--vessel='))?.split('=')[1] ?? 'tern1';
const ctx = await context(mode);
const dep = loadDeployment(ctx);
const chest = dep.chest.address as Addr;
const v = vesselOf(dep, key);
const vid = BigInt(v.id);
const steps: any[] = [];
const bal = async (a: Addr) => (await ctx.p.readContract({ address: XLAYER.usdt0, abi: erc20Abi, functionName: 'balanceOf', args: [a] })) as bigint;
const snapshot = async () => {
  const vv = await vesselView(ctx, chest, vid);
  const balances = await Promise.all(v.berths.map((b: any) => bal(b.account)));
  return { unpaidDays: vv.unpaidDays, abandoned: vv.abandoned, running: vv.running, reserveLocked: vv.reserveLocked, balances };
};

for (const b of v.berths) if (b.signOnTx) steps.push({ kind: 'signed-on', berth: b.index, crew: b.crew, tx: b.signOnTx });
if (v.lockTx) steps.unshift({ kind: 'reserve-locked', tx: v.lockTx });
if (v.fundTx) steps.push({ kind: 'running-funded', tx: v.fundTx });
console.log(`Playing ${v.name} (vessel ${vid}, ${mode})`);
let lit = false;
for (let day = 1; day <= 40 && !lit; day++) {
  const vv = await vesselView(ctx, chest, vid);
  await waitUntil(ctx, Number(vv.lastTick) + Number(vv.shipDay));
  const r = await write(ctx, ctx.keeper, { address: chest, abi: chestAbi, functionName: 'settle', args: [vid, 1] });
  const rc = await ctx.p.getTransactionReceipt({ hash: r.hash });
  const evs = decodeLogs(rc.logs);
  const names = evs.map((e) => e.eventName).filter((n) => !['Paid', 'NoticeSent'].includes(n));
  const snap = await snapshot();
  const step = { kind: names.includes('Released') ? 'released' : names.includes('FlareLit') ? 'lit' : names.includes('Warned') ? 'warned' : names.includes('DayPaid') ? 'day-paid' : 'day-unpaid', day, tx: r.hash, block: r.block, gasUsed: r.gasUsed, events: names, ...snap };
  steps.push(step);
  console.log(`  day ${day}: ${step.kind.padEnd(10)} unpaid ${snap.unpaidDays} berth balances ${snap.balances.map((b: bigint) => formatUnits(b, 6)).join(' / ')}  ${r.hash}`);
  lit = snap.abandoned;
}
if (!lit) throw new Error('vessel did not light');
const notices = [];
for (const b of v.berths) {
  const ib = await inbox(ctx, b.account);
  const bv = await berthView(ctx, chest, vid, b.index);
  notices.push({ berth: b.index, account: b.account, endpoint: ib.endpoint, count: ib.count, entries: ib.entries.map((e: any) => ({ index: e.index, from: e.from, block: e.blockNumber, ts: e.timestamp, digest: e.digest })), status: bv.status });
}
const out = { mode, vessel: v.name, vesselId: vid, recordedAt: new Date().toISOString(), chainTime: await chainNow(ctx), chest, steps, notices };
mkdirSync('data', { recursive: true });
writeFileSync(`data/voyage-${key}-${mode}.json`, JSON.stringify(out, jsonSafe, 2) + '\n');
console.log(`recorded data/voyage-${key}-${mode}.json; notices per berth: ${notices.map((n) => n.count).join(', ')}`);
void noticeDigest;
