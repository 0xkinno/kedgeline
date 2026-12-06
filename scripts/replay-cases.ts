// Replay every public ITF abandonment case through the real compiled Flare netlist.
// Daily ticks, no wages paid, crew aboard, threshold code 0 (60 days). Outputs data/replay.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { beat } from '../src/core/tap02';
import { compileFlare, flareInput, flareOutputs } from '../src/chips/flare';

const parse = (t: string) => {
  const rows: string[][] = []; let row: string[] = [], cur = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"' && t[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += ch;
  }
  return rows;
};
const [head, ...body] = parse(readFileSync('data/cases.csv', 'utf8'));
const cases = body.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
const circuit = compileFlare();
const noResolve = () => { throw new Error('no refs'); };
const DAYS_PER_MONTH = 30, COVER_MONTHS = 4;

function daysToLight(maxDays: number): number | null {
  let state = new Array(7).fill(0);
  for (let d = 1; d <= maxDays; d++) {
    const inp = flareInput({ tick: true, aboard: true, code: 0 });
    const bits = Array.from({ length: 8 }, (_, i) => (inp >> i) & 1);
    const r = beat(circuit, state, bits, noResolve);
    state = r.newState;
    const o = flareOutputs(r.outputs.reduce((a, b, i) => a | (b << i), 0));
    if (o.RELEASE) return d;
  }
  return null;
}
const lightDay = daysToLight(400);

let replayed = 0, noData = 0, underTwo = 0, lit = 0, seafarers = 0, owed = 0, covered = 0, fully = 0, noCrew = 0;
const byYear: Record<string, { cases: number; seafarers: number }> = {};
for (const c of cases) {
  const m = parseFloat(c.months_owed), s = parseInt(c.seafarers, 10);
  if (!Number.isFinite(m)) { noData++; continue; }
  if (!Number.isFinite(s)) { noCrew++; continue; }
  replayed++;
  const days = m * DAYS_PER_MONTH;
  if (days < (lightDay ?? Infinity)) underTwo++; else lit++;
  seafarers += s; owed += m * s; covered += Math.min(m, COVER_MONTHS) * s;
  if (m <= COVER_MONTHS) fully++;
  (byYear[c.reported_year] ??= { cases: 0, seafarers: 0 }).cases++;
  byYear[c.reported_year].seafarers += s;
}
const out = {
  source: 'https://www.itfseafarers.org/en/directories/abandonment-list',
  retrieved: cases[0]?.retrieved, rows: cases.length,
  rule: { daysPerMonth: DAYS_PER_MONTH, thresholdCode: 0, thresholdDays: 60, coverMonths: COVER_MONTHS, lightDayFromNetlist: lightDay },
  replayed, noMonthsData: noData, noCrewData: noCrew,
  litByCounter: lit, underThreshold: underTwo,
  seafarers, crewMonthsOwed: Math.round(owed * 10) / 10, crewMonthsCovered: Math.round(covered * 10) / 10,
  casesFullyCovered: fully, byReportedYear: byYear,
};
writeFileSync('data/replay.json', JSON.stringify(out, null, 2) + '\n');
console.log(out);
