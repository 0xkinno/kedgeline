// Seeded voyage simulation through the real compiled Flare netlist. Counts both error directions:
// false lights (lit while wages were paid inside the threshold) and missed lights (abandoned, never lit).
import { writeFileSync } from 'node:fs';
import { beat } from '../src/core/tap02';
import { compileFlare, flareInput, flareOutputs, TH } from '../src/chips/flare';

let seed = 0x4b45444c; // fixed seed, results are reproducible
const rnd = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 2 ** 32; };
const circ = compileFlare();
const nr = () => { throw new Error('no refs'); };
const N = 20000;
let falseLights = 0, missedLights = 0, lit = 0, paidThrough = 0, abandonedTruth = 0;
for (let v = 0; v < N; v++) {
  const code = Math.floor(rnd() * 8), th = TH[code];
  const abandoned = rnd() < 0.5;
  // truth: abandoned crews stop being paid at a random day and never resume; healthy crews are paid every gap < th
  const stopDay = 1 + Math.floor(rnd() * 40);
  const days = stopDay + th + 5;
  let state = new Array(7).fill(0), lastPaid = 0, gotLight = false;
  for (let d = 1; d <= days; d++) {
    const paid = abandoned ? d < stopDay && rnd() < 0.9 : rnd() < 0.85 || d - lastPaid >= th - 1;
    if (paid) lastPaid = d;
    const inp = flareInput({ tick: true, aboard: true, paid, code });
    const r = beat(circ, state, Array.from({ length: 8 }, (_, i) => (inp >> i) & 1), nr);
    state = r.newState;
    if (flareOutputs(r.outputs.reduce((a, b, i) => a | (b << i), 0)).RELEASE) gotLight = true;
  }
  // an unpaid run reaches th only if the last payment is at least th days before the end
  const trulyAbandoned = abandoned && days - lastPaid >= th;
  if (trulyAbandoned) abandonedTruth++; else paidThrough++;
  if (gotLight) lit++;
  if (gotLight && !trulyAbandoned) falseLights++;
  if (!gotLight && trulyAbandoned) missedLights++;
}
const out = { voyages: N, seed: '0x4b45444c', abandonedTruth, paidThrough, lit, falseLights, missedLights, note: 'Simulated through the compiled netlist; on-chain behaviour is covered by the fork voyage and exhaustive transition proofs.' };
writeFileSync('data/voyages-sim.json', JSON.stringify(out, null, 2) + '\n');
console.log(out);
if (falseLights || missedLights) process.exit(1);
