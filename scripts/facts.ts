// Single source for every number shown in the README, docs and UI. Run: npm run facts. CI fails if docs/FACTS.json is stale (--check).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { compileFlare, TH } from '../src/chips/flare';
import { compileGangway } from '../src/chips/gangway';
import { compileBerth } from '../src/chips/berth';
import { counts } from '../src/core/tap02';
import { SHARE, MONTHLY, FARE, FEE_BPS, TERM_DAYS } from './lib/plan';

const j = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const opt = (p: string) => (existsSync(p) ? j(p) : null);
const gc = (c: { recs: any[] }) => counts(c.recs);
const flare = gc(compileFlare()), gangway = gc(compileGangway()), berth = gc(compileBerth());
const replay = j('data/replay.json'), sim = j('data/voyages-sim.json'), cross = j('data/crosscheck-reference.json');
const pt = j('data/proof-transitions-fork.json'), pg = j('data/proof-gangway-fork.json');
const live = { transitions: opt('data/proof-transitions-xlayer.json'), gangway: opt('data/proof-gangway-xlayer.json'), dep: opt('deployments/xlayer.json') };
const sources = j('data/sources.json');
const usd = (n: bigint) => String(Number(n) / 1e6);

const facts = {
  generated: 'by scripts/facts.ts, do not edit by hand',
  chain: { id: 196, name: 'X Layer' },
  chips: { flare: { ...flare, states: 2 ** 7, transitions: 2 ** 15 }, gangway: { ...gangway }, berth: { ...berth }, thresholdsDays: [...TH] },
  proof: {
    transitions: { total: pt.pairs, matched: pt.matched, mismatches: pt.mismatchCount, where: 'fork of X Layer at block ' + pt.blocks[0], onMainnet: live.transitions ? { total: live.transitions.pairs, matched: live.transitions.matched } : null },
    gangway: { inputs: pg.inputs, matched: pg.matched, onMainnet: live.gangway ? { inputs: live.gangway.inputs, matched: live.gangway.matched } : null },
    referenceCrosscheck: cross,
  },
  cases: {
    source: replay.source, retrieved: replay.retrieved, rows: replay.rows, replayed: replay.replayed, noMonthsData: replay.noMonthsData,
    litByCounter: replay.litByCounter, underThreshold: replay.underThreshold, seafarers: replay.seafarers,
    crewMonthsOwed: replay.crewMonthsOwed, crewMonthsCovered: replay.crewMonthsCovered, casesFullyCovered: replay.casesFullyCovered,
    coveredShare: Math.round((replay.crewMonthsCovered / replay.crewMonthsOwed) * 1000) / 10,
  },
  simulation: { voyages: sim.voyages, falseLights: sim.falseLights, missedLights: sim.missedLights },
  wages: { monthlyUsdt0: usd(MONTHLY), fareUsdt0: usd(FARE), reservePerBerthUsdt0: usd(SHARE), termDays: TERM_DAYS, protocolFeeBps: FEE_BPS, coverMonths: 4 },
  sourced: Object.fromEntries(sources.facts.map((f: any) => [f.id, f.value])),
  sourcedRetrieved: sources.retrieved,
  community: (() => { const c = opt('data/community-xlayer.json'); return c ? { outsideTeam: c.outsideTeam, aboard: c.aboard, berths: c.berths, readAt: c.at } : null; })(),
  allotment: (() => { const a = opt('data/allotment-xlayer.json'); return a ? { amountUsdt0: a.amount, openTx: a.openTx, transferTx: a.transferTx } : null; })(),
  relay: (() => { const r = opt('data/relay-xlayer.json'); return r ? { signOnTx: r.signOn.tx, testifyTx: r.testify.tx, relayer: r.relayer } : null; })(),
  mainnet: live.dep ? { chest: live.dep.chest.address, block: live.dep.block, vessels: live.dep.vessels.length, circuits: Object.keys(live.dep.circuits).length } : null,
};
const out = JSON.stringify(facts, null, 2) + '\n';
if (process.argv.includes('--check')) {
  const cur = existsSync('docs/FACTS.json') ? readFileSync('docs/FACTS.json', 'utf8') : '';
  if (cur !== out) { console.error('docs/FACTS.json is stale, run npm run facts'); process.exit(1); }
  console.log('FACTS current'); process.exit(0);
}
mkdirSync('docs', { recursive: true });
writeFileSync('docs/FACTS.json', out);
console.log(out);
