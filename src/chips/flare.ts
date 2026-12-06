import { Net } from '../core/net';
import type { Circuit } from '../core/tap02';
export const TH = [60, 45, 30, 21, 14, 7, 3, 1] as const;
export const HALF = TH.map((t) => Math.ceil(t / 2));
export const FLARE = { nIn: 8, nOut: 6, nState: 7 } as const;

export function compileFlare(): Circuit {
  const n = new Net(8);
  const [TICK, PAID, ABOARD, TEST, REPAT] = [0, 1, 2, 3, 4].map((i) => n.in(i));
  const code = [5, 6, 7].map((i) => n.in(i));
  const c = Array.from({ length: 6 }, () => n.latch()); // state bits 0..5
  const A = n.latch();                                   // state bit 6
  const live = n.andN([TICK, ABOARD, n.not(A)]);
  // saturating increment
  let carry = 1; const s: number[] = [];
  for (const bit of c) { s.push(n.xor(bit, carry)); carry = n.and(bit, carry); }
  const inc = s.map((b) => n.or(b, carry)); // all ones if c was 63
  const sel = Array.from({ length: 8 }, (_, k) => n.eqConst(code, k));
  const reached = n.orN(sel.map((sk, k) => n.and(sk, n.geConst(inc, TH[k]))));
  const halfReached = n.orN(sel.map((sk, k) => n.and(sk, n.geConst(inc, HALF[k]))));
  const notPaid = n.not(PAID);
  const nextC = c.map((ci, i) => n.or(n.and(n.not(live), ci), n.andN([live, notPaid, inc[i]])));
  const lightDays = n.andN([live, notPaid, reached]);
  const lightTest = n.andN([ABOARD, n.not(A), TEST]);
  const lightRepat = n.andN([ABOARD, n.not(A), REPAT]);
  const newA = n.orN([A, lightDays, lightTest, lightRepat]);
  c.forEach((ci, i) => n.setLatch(ci, nextC[i]));
  n.setLatch(A, newA);
  const zero = n.not(n.orN(nextC));
  const outs = [
    n.and(live, PAID),                       // PAY_DAY
    n.and(live, notPaid),                    // ACCRUE
    newA,                                    // ABANDONED
    n.and(newA, n.not(A)),                   // RELEASE
    n.andN([live, notPaid, halfReached]),    // WARN
    n.and(n.not(newA), zero),                // SURPLUS_OK
  ];
  return { nIn: 8, nOut: 6, recs: n.finish(outs) };
}

/** Plain-code model used to check the circuit on all 32,768 transitions. */
export function flareModel(state: number, input: number): { state: number; out: number } {
  const bit = (x: number, i: number) => (x >> i) & 1;
  const [tick, paid, aboard, test, repat] = [0, 1, 2, 3, 4].map((i) => bit(input, i));
  const code = (input >> 5) & 7;
  const c = state & 63, A = bit(state, 6);
  const live = tick & aboard & (1 - A);
  const inc = Math.min(c + 1, 63);
  const nextC = live ? (paid ? 0 : inc) : c;
  const lightDays = live & (1 - paid) & (inc >= TH[code] ? 1 : 0);
  const lightTest = aboard & (1 - A) & test;
  const lightRepat = aboard & (1 - A) & repat;
  const newA = A | lightDays | lightTest | lightRepat;
  const out = (live & paid) | ((live & (1 - paid)) << 1) | (newA << 2) | ((newA & (1 - A)) << 3)
    | ((live & (1 - paid) & (inc >= HALF[code] ? 1 : 0)) << 4) | (((1 - newA) & (nextC === 0 ? 1 : 0)) << 5);
  return { state: nextC | (newA << 6), out };
}

export const FLARE_IN = ['TICK', 'PAID', 'ABOARD', 'TESTIMONY', 'REPAT', 'TH0', 'TH1', 'TH2'] as const;
export const FLARE_OUT = ['PAY_DAY', 'ACCRUE', 'ABANDONED', 'RELEASE', 'WARN', 'SURPLUS_OK'] as const;
/** Pack the Flare inputs the way the chest does (bit 0 first). */
export const flareInput = (o: { tick?: boolean; paid?: boolean; aboard?: boolean; testimony?: boolean; repat?: boolean; code?: number }): number =>
  (o.tick ? 1 : 0) | (o.paid ? 2 : 0) | (o.aboard ? 4 : 0) | (o.testimony ? 8 : 0) | (o.repat ? 16 : 0) | (((o.code ?? 0) & 7) << 5);
export const flareOutputs = (out: number) => Object.fromEntries(FLARE_OUT.map((n, i) => [n, ((out >> i) & 1) === 1])) as Record<(typeof FLARE_OUT)[number], boolean>;
/** Pinned canary beat: state 0x00, TICK + ABOARD + code 0 -> ACCRUE, counter 1. */
export const CANARY = { state: 0x00, input: 0x05 } as const;
