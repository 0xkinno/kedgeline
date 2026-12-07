// Deploy the whole Kedgeline set: chips, harbour, chest, vessels. `--fork` rehearses on an anvil fork of X Layer mainnet;
// `--live` spends real OKB and USD₮0 and needs KEDGELINE_GO=yes. `--plan` prints the exact cost from live reads and stops.
import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'node:fs';
import { formatEther, formatUnits, type Hex } from 'viem';
import { context, fundOnFork, jsonSafe, type Ctx, type Mode } from './lib/env';
import { tapeOut } from './lib/tapeout';
import { write, chestAbi, berthData, TERMS_HASH, domain, articlesTypes } from './lib/chest';
import { XLAYER, type Addr } from '../src/chain/addresses';
import { circuitsAbi, transistorsAbi, openerAbi, erc20Abi, hubAbi } from '../src/chain/abis';
import { compileFlare, CANARY } from '../src/chips/flare';
import { compileGangway } from '../src/chips/gangway';
import { compileBerth } from '../src/chips/berth';
import { counts, encode, toHex } from '../src/core/tap02';
import { keccak256 } from 'viem';
import { flareModel } from '../src/chips/flare';
import bytecodeJson from '../src/chain/chest.bytecode.json';
import { VESSELS, MONTHLY, FARE, reserveFor, reserveToLock, drillReserve, feeOn, FEE_BPS, TERM_DAYS } from './lib/plan';

const args = process.argv.slice(2);
const mode: Mode = args.includes('--live') ? 'live' : 'fork';
const planOnly = args.includes('--plan');
const openSite = args.includes('--open-site');
const ctx = await context(mode);
const cpu = XLAYER.hubProcessor212 as Addr;
const outFile = `deployments/${mode === 'live' ? 'xlayer' : 'fork'}.json`;
mkdirSync('deployments', { recursive: true });
const state: Record<string, any> = existsSync(outFile) && !args.includes('--fresh') ? JSON.parse(readFileSync(outFile, 'utf8')) : {};
const spares: bigint[] = (process.env.SPARE_BERTH_IDS ?? '').split(',').filter(Boolean).map(BigInt); // already taped with the berth netlist, held by the deployer
const save = () => writeFileSync(outFile, JSON.stringify(state, jsonSafe, 2) + '\n');

const berthChips = VESSELS.reduce((n, v) => n + v.berths, 0);
void reserveFor;
const flare = compileFlare(), gangway = compileGangway(), berth = compileBerth();
const nandNeeded = BigInt(counts(flare.recs).nand + counts(gangway.recs).nand + 1 /*harbour*/ + 1 /*site*/ + berthChips);
const latchNeeded = BigInt(counts(flare.recs).latch);

async function costPlan() {
  const tr = await ctx.p.readContract({ address: cpu, abi: circuitsAbi, functionName: 'transistors' }) as Addr;
  const [mp, pf, tf, openFee] = await Promise.all([
    ctx.p.readContract({ address: tr, abi: transistorsAbi, functionName: 'mintPrice' }),
    ctx.p.readContract({ address: tr, abi: transistorsAbi, functionName: 'protocolFee' }),
    ctx.p.readContract({ address: cpu, abi: circuitsAbi, functionName: 'TAPEOUT_FEE' }),
    ctx.p.readContract({ address: XLAYER.opener, abi: openerAbi, functionName: 'FEE' }),
  ]);
  const circuits = 4n + BigInt(berthChips);
  const mintCost = (nandNeeded + latchNeeded) * mp + 2n * pf;
  const tapeCost = circuits * tf;
  const openHarbour = openFee;
  const openSiteFee = openSite ? openFee : 0n;
  const gasEst = 12_000_000n; // chest + registrations + signatures, a few million gas total at ~0.02 gwei
  const totalOkb = mintCost + tapeCost + openHarbour + openSiteFee;
  let reserve = 0n, running = 0n, fees = 0n;
  for (const v of VESSELS) { const r = reserveToLock(v); reserve += r; fees += feeOn(r); running += v.running; }
  // the refusal drill locks its reserve later (scripts/refusals.ts), plan for it now
  { const r = drillReserve(); reserve += r; fees += feeOn(r); running += 6_000n; }
  const plan = {
    processor: cpu, mintPrice: mp, protocolFeePerMintCall: pf, tapeoutFee: tf, openerFee: openFee,
    transistors: { nand: nandNeeded, latch: latchNeeded, mintCalls: 2 }, circuits,
    okb: { mint: mintCost, tapeout: tapeCost, openHarbour, openSite: openSiteFee, total: totalOkb, gasReserve: 0n },
    usdt0: { reserve, running, protocolFee: fees, total: reserve + running + fees, feeBps: FEE_BPS },
    note: 'gas on X Layer is a small fraction of OKB; keep a margin',
  };
  void gasEst;
  return plan;
}

const plan = await costPlan();
console.log(`\nKedgeline deployment plan (${mode})`);
console.log(`  chips on processor #212 ${cpu}: Gangway (${counts(gangway.recs).nand} NAND), Flare (${counts(flare.recs).nand} NAND + ${counts(flare.recs).latch} LATCH), harbour, site, ${berthChips} berth chips`);
console.log(`  OKB:    mint ${formatEther(plan.okb.mint)} + tapeout ${formatEther(plan.okb.tapeout)} + open harbour ${formatEther(plan.okb.openHarbour)} + open site ${formatEther(plan.okb.openSite)} = ${formatEther(plan.okb.total)} (plus gas)`);
console.log(`  USD₮0:  reserve ${formatUnits(plan.usdt0.reserve, 6)} + running ${formatUnits(plan.usdt0.running, 6)} + protocol fee ${formatUnits(plan.usdt0.protocolFee, 6)} = ${formatUnits(plan.usdt0.total, 6)}`);
if (planOnly) { writeFileSync(`deployments/plan-${mode}.json`, JSON.stringify(plan, jsonSafe, 2) + '\n'); process.exit(0); }

if (mode === 'fork') await fundOnFork(ctx);
const ownerAddr = ctx.keys.DEPLOYER.address;
const log = ctx.log;

// 1. bulk-mint the transistors every circuit will burn
log('1. minting transistors');
{
  const tr = await ctx.p.readContract({ address: cpu, abi: circuitsAbi, functionName: 'transistors' }) as Addr;
  const mp = plan.mintPrice, pf = plan.protocolFeePerMintCall;
  for (const [id, need] of (state.chest ? [] : [[0n, nandNeeded], [1n, latchNeeded]]) as [bigint, bigint][]) {
    const have = await ctx.p.readContract({ address: tr, abi: transistorsAbi, functionName: 'balanceOf', args: [ownerAddr, id] });
    if (have >= need) continue;
    const r = await write(ctx, ctx.owner, { address: tr, abi: transistorsAbi, functionName: 'mint', args: [id, need - have], value: (need - have) * mp + pf });
    log(`   minted ${need - have} ${id === 0n ? 'NAND' : 'LATCH'} (${r.hash})`);
  }
}
// 2. tape out chips (Gangway first, then Flare), harbour and site
log('2. taping out chips');
state.chain = 196; state.mode = mode; state.processor = cpu; state.deployer = ownerAddr; state.circuits = state.circuits ?? {};
const tape = async (key: string, c: typeof flare) => {
  if (state.circuits[key]) return;
  const r = await tapeOut(ctx.p, ctx.owner, cpu, c, log);
  const info = await ctx.p.readContract({ address: cpu, abi: circuitsAbi, functionName: 'circuitInfo', args: [r.id] });
  state.circuits[key] = { id: r.id, hash: keccak256(r.nl), tx: r.hash, nIn: info[0], nOut: info[1], nState: info[2], gateCount: info[3] };
  save();
};
await tape('gangway', gangway);
await tape('flare', flare);
await tape('harbour', berth);
await tape('site', berth);
// 3. open the harbour container so the chest can send TapeSend notices (and the site container for DeWEB, only on request)
log('3. opening containers');
for (const key of ['harbour', ...(openSite ? ['site'] : [])]) {
  const id = state.circuits[key].id as bigint;
  const opened = await ctx.p.readContract({ address: XLAYER.opener, abi: openerAbi, functionName: 'isOpened', args: [cpu, id] });
  if (!opened) { const r = await write(ctx, ctx.owner, { address: XLAYER.opener, abi: openerAbi, functionName: 'open', args: [cpu, id], value: plan.openerFee }); log(`   opened ${key} container (${r.hash})`); state.circuits[key].openTx = r.hash; }
  state.circuits[key].container = await ctx.p.readContract({ address: XLAYER.opener, abi: openerAbi, functionName: 'accountOf', args: [cpu, id] });
}
save();
// 4. the chest
log('4. deploying KedgelineChest');
if (!state.chest) {
  const canaryModel = flareModel(CANARY.state, CANARY.input);
  const canary = ('0x' + [CANARY.state, CANARY.input, canaryModel.state, canaryModel.out].map((b) => b.toString(16).padStart(2, '0')).join('')) as Hex;
  const pins = {
    factory: XLAYER.factory, hub: XLAYER.hub, opener: XLAYER.opener, token: XLAYER.usdt0,
    flareCpu: cpu, flareId: state.circuits.flare.id, flareHash: state.circuits.flare.hash, canary,
    gangwayCpu: cpu, gangwayId: state.circuits.gangway.id, gangwayHash: state.circuits.gangway.hash,
    harbourCircuits: cpu, harbourId: state.circuits.harbour.id, feeBps: FEE_BPS, treasury: ownerAddr,
  };
  const hash = await ctx.owner.deployContract({ account: ctx.owner.account!, chain: ctx.owner.chain, abi: chestAbi, bytecode: bytecodeJson.bytecode as Hex, args: [pins] } as never);
  const rc = await ctx.p.waitForTransactionReceipt({ hash });
  if (rc.status !== 'success' || !rc.contractAddress) throw new Error('chest deploy failed');
  const crewModule = await ctx.p.readContract({ address: rc.contractAddress, abi: chestAbi, functionName: 'CREW_MODULE' }) as Addr;
  state.chest = { address: rc.contractAddress, crewModule, tx: hash, block: rc.blockNumber, gasUsed: rc.gasUsed, pins, runtimeBytes: bytecodeJson.chestRuntimeBytes, crewRuntimeBytes: bytecodeJson.crewRuntimeBytes };
  log(`   chest ${rc.contractAddress}, crew module ${crewModule} (${hash})`);
  save();
}
const chest = state.chest.address as Addr;
// 5. hand the harbour circuit to the chest
log('5. harbour circuit to the chest');
{
  const holder = await ctx.p.readContract({ address: cpu, abi: circuitsAbi, functionName: 'ownerOf', args: [state.circuits.harbour.id] });
  if (holder.toLowerCase() !== chest.toLowerCase()) {
    const r = await write(ctx, ctx.owner, { address: cpu, abi: circuitsAbi, functionName: 'safeTransferFrom', args: [ownerAddr, chest, state.circuits.harbour.id] });
    state.circuits.harbour.toChestTx = r.hash; log(`   ${r.hash}`);
  }
}
// 6. vessels, berth chips, reserve, running funds, sign-ons
log('6. vessels');
state.vessels = state.vessels ?? [];
{
  const approveFor = VESSELS.reduce((n, v) => n + reserveToLock(v) + feeOn(reserveToLock(v)) + v.running, 0n) + drillReserve() + feeOn(drillReserve()) + 100_000n;
  const allowance = await ctx.p.readContract({ address: XLAYER.usdt0, abi: erc20Abi, functionName: 'allowance', args: [ownerAddr, chest] });
  if (allowance < approveFor) await write(ctx, ctx.owner, { address: XLAYER.usdt0, abi: erc20Abi, functionName: 'approve', args: [chest, approveFor] });
}
const cursorRead = async () => (await ctx.p.readContract({ address: chest, abi: chestAbi, functionName: 'vesselCount' })) as bigint;
const signOns = async (v: (typeof VESSELS)[number], rec: any) => {
  for (let i = 0; i < v.crew.length; i++) {
    if (rec.berths[i].signOnTx) continue;
    const who = v.crew[i]; const w = who === 'CREW_A' ? ctx.crewA : ctx.crewB;
    const a = { vesselId: BigInt(rec.id), berthIndex: i, crew: ctx.keys[who].address, monthlyWage: MONTHLY, fare: FARE, termDays: TERM_DAYS, termsHash: TERMS_HASH };
    const sig = await w.signTypedData({ account: w.account!, domain: domain(chest), types: articlesTypes, primaryType: 'Articles', message: a });
    const so = await write(ctx, w, { address: chest, abi: chestAbi, functionName: 'signOn', args: [BigInt(rec.id), i, a, sig] });
    rec.berths[i].crew = ctx.keys[who].address; rec.berths[i].signOnTx = so.hash; save();
  }
};
for (const v of VESSELS) {
  const done = state.vessels.find((x: any) => x.key === v.key);
  if (done) { await signOns(v, done); continue; }
  log(`   ${v.name}`);
  const rec: any = { key: v.key, name: v.name, shipDay: v.shipDay, thCode: v.th, note: v.note, berths: [] };
  // REUSE_VESSEL_ID resumes a vessel that was registered on chain but never recorded because a later step failed.
  if (process.env.REUSE_VESSEL_ID && v.key === process.env.REUSE_VESSEL_KEY) { rec.id = BigInt(process.env.REUSE_VESSEL_ID); rec.registerTx = process.env.REUSE_VESSEL_TX ?? ''; }
  else {
    const reg = await write(ctx, ctx.owner, { address: chest, abi: chestAbi, functionName: 'registerVessel', args: [v.name, ('0x' + v.imo.toString(16).padStart(64, '0')) as Hex, v.shipDay, v.th] });
    rec.id = await cursorRead(); rec.registerTx = reg.hash;
  }
  for (let i = 0; i < v.berths; i++) {
    const t = spares.length ? { id: spares.shift()!, hash: 'reused' } : await tapeOut(ctx.p, ctx.owner, cpu, berth, () => {});
    const tx = await write(ctx, ctx.owner, { address: cpu, abi: circuitsAbi, functionName: 'safeTransferFrom', args: [ownerAddr, chest, t.id, berthData(rec.id, MONTHLY, FARE, TERM_DAYS)] });
    const acct = await ctx.p.readContract({ address: XLAYER.opener, abi: openerAbi, functionName: 'accountOf', args: [cpu, t.id] });
    rec.berths.push({ index: i, circuitId: t.id, account: acct, tapeTx: t.hash, toChestTx: tx.hash });
  }
  if (v.lock !== false) { const lock = await write(ctx, ctx.owner, { address: chest, abi: chestAbi, functionName: 'lockReserve', args: [rec.id, reserveFor(v.berths)] }); rec.lockTx = lock.hash; }
  if (v.running > 0n) { const f = await write(ctx, ctx.owner, { address: chest, abi: chestAbi, functionName: 'fundRunning', args: [rec.id, v.running] }); rec.fundTx = f.hash; }
  await signOns(v, rec);
  state.vessels.push(rec); save();
}
state.deployedAt = new Date().toISOString();
state.fees = { mintPrice: plan.mintPrice, protocolFee: plan.protocolFeePerMintCall, tapeoutFee: plan.tapeoutFee, openerFee: plan.openerFee };
state.block = (await ctx.p.getBlockNumber());
save();
log(`\ndone: ${outFile}`);
// quick read-back
const v1 = await ctx.p.readContract({ address: chest, abi: chestAbi, functionName: 'vessel', args: [1n] }) as any;
log('vessel 1 reserveLocked', formatUnits(v1.reserveLocked, 6), 'aboard', v1.aboard);
void hubAbi;
