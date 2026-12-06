// Every refusal as a real reverted transaction, plus the testimony path. Runs on the refusal drill vessel. `--fork` or `--live`.
import { writeFileSync } from 'node:fs';
import { formatUnits, type Hex } from 'viem';
import { context, jsonSafe, type Mode } from './lib/env';
import { write, writeExpectRevert, chestAbi, TERMS_HASH, domain, articlesTypes, testimonyTypes } from './lib/chest';
import { loadDeployment, vesselOf, vesselView, inbox, chainNow } from './lib/voyage';
import { XLAYER, type Addr } from '../src/chain/addresses';
import { erc20Abi } from '../src/chain/abis';
import { MONTHLY, FARE, TERM_DAYS, SHARE, feeOn, drillReserve } from './lib/plan';

const mode: Mode = process.argv.includes('--live') ? 'live' : 'fork';
const ctx = await context(mode);
const dep = loadDeployment(ctx);
const chest = dep.chest.address as Addr;
const v = vesselOf(dep, 'drill');
const vid = BigInt(v.id);
const crewWallets = [ctx.crewA, ctx.crewB, ctx.keeper];
const results: any[] = [];
const record = async (label: string, expected: string, p: Promise<any>) => {
  const r = await p;
  const ok = r.status === 'reverted' && r.reason.startsWith(expected);
  results.push({ label, expected, reason: r.reason, tx: r.hash, block: r.block, status: r.status, ok });
  console.log(`${ok ? 'REFUSED ' : 'UNEXPECTED'} ${label.padEnd(48)} ${r.reason}  ${r.hash}`);
  if (!ok) throw new Error(`refusal "${label}" did not behave: ${r.status} ${r.reason}`);
};
const articles = (i: number, over: Partial<{ fare: bigint }> = {}) => ({ vesselId: vid, berthIndex: i, crew: crewWallets[i].account!.address, monthlyWage: MONTHLY, fare: over.fare ?? FARE, termDays: TERM_DAYS, termsHash: TERMS_HASH });
const sign = (w: typeof ctx.crewA, a: ReturnType<typeof articles>) => w.signTypedData({ account: w.account!, domain: domain(chest), types: articlesTypes, primaryType: 'Articles', message: a });
const signOnArgs = (i: number, a: ReturnType<typeof articles>, sig: Hex) => ({ address: chest, abi: chestAbi, functionName: 'signOn', args: [vid, i, a, sig] });

// 1. sign-on with no reserve locked
await record('sign-on without a locked reserve', 'SignOnRefused(1)', sign(ctx.crewA, articles(0)).then((sig) => writeExpectRevert(ctx, ctx.owner, signOnArgs(0, articles(0), sig))));
// lock the drill reserve
const total = drillReserve(v.berths.length) + feeOn(drillReserve(v.berths.length));
const allowance = (await ctx.p.readContract({ address: XLAYER.usdt0, abi: erc20Abi, functionName: 'allowance', args: [ctx.keys.DEPLOYER.address, chest] })) as bigint;
if (allowance < total) await write(ctx, ctx.owner, { address: XLAYER.usdt0, abi: erc20Abi, functionName: 'approve', args: [chest, total] });
const lock = await write(ctx, ctx.owner, { address: chest, abi: chestAbi, functionName: 'lockReserve', args: [vid, drillReserve(v.berths.length)] });
results.push({ label: 'reserve locked for the drill vessel', tx: lock.hash, block: lock.block, status: lock.status, ok: true });
// 2. terms that differ from the berth's
await record('sign-on with terms that differ from the berth', 'SignOnRefused(2)', sign(ctx.crewA, articles(0, { fare: FARE + 1n })).then((sig) => writeExpectRevert(ctx, ctx.owner, signOnArgs(0, articles(0, { fare: FARE + 1n }), sig))));
// 3. signature from someone who is not the crew member named in the articles
await record('sign-on signed by the wrong key', 'SignOnRefused(6)', sign(ctx.crewB, articles(0)).then((sig) => writeExpectRevert(ctx, ctx.owner, signOnArgs(0, articles(0), sig))));
// sign on A and B
const signedOn: any[] = [];
for (const i of [0, 1]) { const a = articles(i); const r = await write(ctx, ctx.owner, signOnArgs(i, a, await sign(crewWallets[i], a)) as never); signedOn.push({ berth: i, tx: r.hash }); results.push({ label: `berth ${i} signs on`, tx: r.hash, block: r.block, status: r.status, ok: r.status === 'success' }); }
// 4. berth already taken
await record('sign-on to a berth already taken', 'SignOnRefused(4)', sign(ctx.crewA, articles(0)).then((sig) => writeExpectRevert(ctx, ctx.owner, signOnArgs(0, articles(0), sig))));
{ const a = articles(2); const r = await write(ctx, ctx.owner, signOnArgs(2, a, await sign(crewWallets[2], a)) as never); results.push({ label: 'berth 2 signs on', tx: r.hash, block: r.block, status: r.status, ok: r.status === 'success' }); }
// 5. testimony with one of three berths
const vv0 = await vesselView(ctx, chest, vid);
const now = await chainNow(ctx);
const day = Math.floor((now - Number(vv0.created)) / Number(vv0.shipDay));
const testimony = async (i: number) => ({ berthIndex: i, sig: await crewWallets[i].signTypedData({ account: crewWallets[i].account!, domain: domain(chest), types: testimonyTypes, primaryType: 'Testimony', message: { vesselId: vid, kind: 1, day, berthIndex: i } }) });
await record('testimony from 1 of 3 berths aboard', 'TestimonyQuorum(1, 2)', testimony(0).then((s) => writeExpectRevert(ctx, ctx.keeper, { address: chest, abi: chestAbi, functionName: 'testify', args: [vid, 1, day, [s]] })));
// 6. a threshold looser than the Convention
await record('register a vessel with threshold code 8 (90 days)', 'BadThreshold(8)', writeExpectRevert(ctx, ctx.owner, { address: chest, abi: chestAbi, functionName: 'registerVessel', args: ['MV Looser Rule', '0x' + '00'.repeat(32), 20, 8] }));
// 7. early release paths
await record('release on chip drift when the chip has not drifted', 'NotDrifted', writeExpectRevert(ctx, ctx.keeper, { address: chest, abi: chestAbi, functionName: 'releaseOnDrift', args: [vid] }));
await record('repatriation light with no overdue request', 'RepatNotPending', writeExpectRevert(ctx, ctx.keeper, { address: chest, abi: chestAbi, functionName: 'pokeRepatriation', args: [vid] }));
// 8. testimony from 2 of 3 lights the flare with zero unpaid days
const sigs = [await testimony(0), await testimony(1)];
const t = await write(ctx, ctx.keeper, { address: chest, abi: chestAbi, functionName: 'testify', args: [vid, 1, day, sigs] });
const after = await vesselView(ctx, chest, vid);
results.push({ label: 'testimony from 2 of 3 berths lights the flare (unpaid days 0)', tx: t.hash, block: t.block, status: t.status, ok: after.abandoned && after.unpaidDays === 0 });
if (!after.abandoned) throw new Error('testimony did not light the flare');
console.log(`LIT        testimony 2 of 3, unpaid days ${after.unpaidDays}  ${t.hash}`);
// 9. the owner tries to withdraw and to cure after the light
await record('owner withdraws surplus after the light', 'SurplusForbidden', writeExpectRevert(ctx, ctx.owner, { address: chest, abi: chestAbi, functionName: 'withdrawSurplus', args: [vid, 1] }));
await record('owner funds wages to cure after the light', 'Abandoned', writeExpectRevert(ctx, ctx.owner, { address: chest, abi: chestAbi, functionName: 'fundRunning', args: [vid, 1] }));
await record('owner locks more reserve after the light', 'Abandoned', writeExpectRevert(ctx, ctx.owner, { address: chest, abi: chestAbi, functionName: 'lockReserve', args: [vid, 1] }));
const settleAfter = await write(ctx, ctx.keeper, { address: chest, abi: chestAbi, functionName: 'settle', args: [vid, 5] });
const stillLit = (await vesselView(ctx, chest, vid)).abandoned;
results.push({ label: 'settle after the light changes nothing; the latch stays lit', tx: settleAfter.hash, block: settleAfter.block, status: settleAfter.status, ok: stillLit });
if (!stillLit) throw new Error('latch unlit');
// balances and notices
const balances = [];
for (const b of v.berths) {
  const bal = (await ctx.p.readContract({ address: XLAYER.usdt0, abi: erc20Abi, functionName: 'balanceOf', args: [b.account] })) as bigint;
  const ib = await inbox(ctx, b.account);
  balances.push({ berth: b.index, account: b.account, balance: bal, notices: ib.count });
  console.log(`berth ${b.index} account ${b.account} holds ${formatUnits(bal, 6)} USD₮0, ${ib.count} TapeSend notice(s)`);
}
void SHARE;
writeFileSync(`data/refusals-${mode}.json`, JSON.stringify({ mode, vessel: v.name, vesselId: vid, chest, recordedAt: new Date().toISOString(), results, balances }, jsonSafe, 2) + '\n');
console.log(`recorded data/refusals-${mode}.json (${results.filter((r) => r.ok).length}/${results.length} ok)`);
