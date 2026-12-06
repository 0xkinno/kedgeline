import { Net } from '../core/net';
import type { Circuit } from '../core/tap02';

export const GANGWAY = { nIn: 6, nOut: 4 } as const;
export const GANGWAY_IN = ['RESERVE_OK', 'TERMS_OK', 'ABANDONED', 'BERTH_FREE', 'TERM_OK', 'SIGNER_OK'] as const;
/** Refusal codes, in priority order. 0 means sign-on allowed. */
export const REFUSAL = ['OK', 'NO_RESERVE', 'TERMS_MISMATCH', 'ABANDONED', 'BERTH_TAKEN', 'TERM_TOO_LONG', 'BAD_SIGNER'] as const;

export function compileGangway(): Circuit {
  const n = new Net(6);
  const [R, T, A, F, M, S] = [0, 1, 2, 3, 4, 5].map((i) => n.in(i));
  const nR = n.not(R), nT = n.not(T), nA = n.not(A), nF = n.not(F), nM = n.not(M), nS = n.not(S);
  const signOn = n.andN([R, T, nA, F, M, S]);
  const c1 = nR;
  const c2 = n.and(R, nT);
  const c3 = n.andN([R, T, A]);
  const c4 = n.andN([R, T, nA, nF]);
  const c5 = n.andN([R, T, nA, F, nM]);
  const c6 = n.andN([R, T, nA, F, M, nS]);
  const outs = [signOn, n.orN([c1, c3, c5]), n.orN([c2, c3, c6]), n.orN([c4, c5, c6])];
  return { nIn: 6, nOut: 4, recs: n.finish(outs) };
}

/** Plain-code model: input bits LSB first, output bit 0 = SIGN_ON, bits 1..3 = refusal code. */
export function gangwayModel(input: number): number {
  const bit = (i: number) => (input >> i) & 1;
  const [R, T, A, F, M, S] = [0, 1, 2, 3, 4, 5].map(bit);
  let code = 0;
  if (!R) code = 1; else if (!T) code = 2; else if (A) code = 3; else if (!F) code = 4; else if (!M) code = 5; else if (!S) code = 6;
  return (code === 0 ? 1 : 0) | (code << 1);
}
export const gangwayCode = (out: number) => (out >> 1) & 7;
