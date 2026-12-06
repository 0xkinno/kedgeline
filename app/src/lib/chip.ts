import { compileFlare, flareInput, flareOutputs, TH, FLARE_OUT, FLARE_IN, flareModel } from '@root/chips/flare';
import { beat, pack, unpack, toHex, fromHex, type Circuit } from '@root/core/tap02';
import { client, circuitsAbi } from './chain';
import { DEP, XLAYER } from './data';
export { TH, FLARE_OUT, FLARE_IN, flareInput, flareOutputs, flareModel };

export const flare: Circuit = compileFlare();
const noRefs = () => { throw new Error('no refs'); };
const bitsOf = (n: number, w: number) => Array.from({ length: w }, (_, i) => (n >> i) & 1);
export const toBits = bitsOf;
export const fromBits = (b: number[]) => b.reduce((a, v, i) => a | (v << i), 0);

/** Every signal of one beat, so the die can light each cell. s[0]=0, s[1]=1, then inputs, then one signal per record. */
export function signals(c: Circuit, state: number[], inputs: number[]) {
  const s: number[] = [0, 1, ...Array.from({ length: c.nIn }, (_, i) => inputs[i] & 1)];
  let sp = 0;
  const base = s.length;
  for (const r of c.recs) {
    if (r.op === 0) s.push(1 - (s[r.a] & s[r.b]));
    else if (r.op === 1) { s.push(state[sp] & 1); sp++; }
  }
  return { s, base };
}
export const run = (state: number, input: number) => {
  const r = beat(flare, bitsOf(state, 7), bitsOf(input, 8), noRefs);
  return { state: fromBits(r.newState), out: fromBits(r.outputs) };
};
/** Replay `days` unpaid daily ticks from a fresh chip and return the state afterwards. */
export function stateAfterUnpaid(days: number, code: number): number {
  let st = 0;
  for (let d = 0; d < days; d++) st = run(st, flareInput({ tick: true, aboard: true, code })).state;
  return st;
}
export async function askChain(state: number, input: number) {
  const id = DEP?.circuits?.flare?.id;
  if (!id) throw new Error('The Flare circuit is not recorded for this network yet.');
  const [ns, out] = (await client.readContract({ address: XLAYER.hubProcessor212 as `0x${string}`, abi: circuitsAbi, functionName: 'step', args: [BigInt(id), toHex(pack(bitsOf(state, 7))), toHex(pack(bitsOf(input, 8)))] })) as [`0x${string}`, `0x${string}`];
  return { state: fromBits(unpack(fromHex(ns), 7)), out: fromBits(unpack(fromHex(out), 6)) };
}
