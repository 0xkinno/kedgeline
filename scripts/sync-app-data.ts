// Collect every generated file the app shows into app/src/data/generated.json. Mainnet records win over fork records.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
const j = (p: string) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null);
const pick = (base: string) => { const m = j(`data/${base}-xlayer.json`); if (m) return { ...m, network: 'mainnet' }; const f = j(`data/${base}-fork.json`); return f ? { ...f, network: 'fork' } : null; };
const csv = readFileSync('data/cases.csv', 'utf8').trim().split('\n');
const parse = (l: string) => { const out: string[] = []; let c = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { out.push(c); c = ''; } else c += ch; } out.push(c); return out; };
const head = parse(csv[0]);
const cases = csv.slice(1).map(parse).filter((r) => r.length === head.length).map((r) => { const o = Object.fromEntries(head.map((h, i) => [h, r[i]])); return { vessel: o.vessel, imo: o.imo, flag: o.flag, country: o.country, months: o.months_owed === '' ? null : Number(o.months_owed), seafarers: o.seafarers === '' ? null : Number(o.seafarers), reported: o.reported, year: o.reported_year }; });
const nl = j('data/netlists.json');
const out = {
  facts: j('docs/FACTS.json'),
  deployment: j('deployments/xlayer.json') ? { ...j('deployments/xlayer.json'), network: 'mainnet' } : null,
  forkDeployment: j('deployments/fork.json'),
  voyage: pick('voyage-tern1'),
  refusals: pick('refusals'),
  proofTransitions: pick('proof-transitions'),
  proofGangway: pick('proof-gangway'),
  allotment: j('data/allotment-xlayer.json'),
  relay: j('data/relay-xlayer.json'),
  community: j('data/community-xlayer.json'),
  replay: j('data/replay.json'),
  sim: j('data/voyages-sim.json'),
  sources: j('data/sources.json'),
  cases,
  netlists: { flare: { hash: nl.flare.hash, hex: nl.flare.netlist, nIn: nl.flare.nIn, nOut: nl.flare.nOut }, gangway: { hash: nl.gangway.hash, hex: nl.gangway.netlist, nIn: nl.gangway.nIn, nOut: nl.gangway.nOut }, canary: nl.canary },
};
mkdirSync('app/src/data', { recursive: true });
writeFileSync('app/src/data/generated.json', JSON.stringify(out) + '\n');
console.log('app data written; deployment:', out.deployment ? 'mainnet' : 'none', 'voyage:', out.voyage?.network ?? 'none');
