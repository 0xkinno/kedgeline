// Compile the chips and write the netlists, gate counts, hashes and model tables.
import { writeFileSync, mkdirSync } from 'node:fs';
import { keccak256 } from 'viem';
import { compileFlare, flareModel, CANARY } from '../src/chips/flare';
import { compileGangway, gangwayModel } from '../src/chips/gangway';
import { compileBerth } from '../src/chips/berth';
import { encode, toHex, counts, stateSize } from '../src/core/tap02';

const noRef = () => { throw new Error('no refs'); };
mkdirSync('data', { recursive: true });
const out: Record<string, unknown> = {};
for (const [name, c] of [['flare', compileFlare()], ['gangway', compileGangway()], ['berth', compileBerth()]] as const) {
  const bytes = encode(c.recs);
  const k = counts(c.recs);
  out[name] = { nIn: c.nIn, nOut: c.nOut, nState: stateSize(c, noRef), netlist: toHex(bytes), hash: keccak256(toHex(bytes)), bytes: bytes.length, ...k };
}
const canary = flareModel(CANARY.state, CANARY.input);
out.canary = { state: CANARY.state, input: CANARY.input, newState: canary.state, outputs: canary.out };
writeFileSync('data/netlists.json', JSON.stringify(out, null, 2) + '\n');
const fm: number[][] = [];
for (let s = 0; s < 128; s++) for (let i = 0; i < 256; i++) { const m = flareModel(s, i); fm.push([m.state, m.out]); }
writeFileSync('data/model-flare.json', JSON.stringify(fm));
writeFileSync('data/model-gangway.json', JSON.stringify(Array.from({ length: 64 }, (_, i) => gangwayModel(i))));
console.log(JSON.stringify(out, null, 2));
