// TAP-02 netlist codec, bit packing and one-beat evaluator.
export type Nand = { op: 0; a: number; b: number };
export type Latch = { op: 1; d: number };
export type Ref = { op: 2; cpu: `0x${string}`; id: bigint; ins: number[]; nOuts: number };
export type Rec = Nand | Latch | Ref;
export interface Circuit { nIn: number; nOut: number; recs: Rec[] }
export type Resolver = (cpu: string, id: bigint) => Circuit;

const u24 = (out: number[], v: number) => {
  if (!Number.isInteger(v) || v < 0 || v > 0xffffff) throw new Error(`u24 out of range: ${v}`);
  out.push((v >> 16) & 255, (v >> 8) & 255, v & 255);
};

export function encode(recs: Rec[]): Uint8Array {
  const out: number[] = [];
  for (const r of recs) {
    if (r.op === 0) { out.push(0); u24(out, r.a); u24(out, r.b); }
    else if (r.op === 1) { if (r.d < 0) throw new Error('latch d unset'); out.push(1); u24(out, r.d); }
    else {
      out.push(2);
      const hex = r.cpu.slice(2).toLowerCase().padStart(40, '0');
      for (let i = 0; i < 40; i += 2) out.push(parseInt(hex.slice(i, i + 2), 16));
      for (let i = 7; i >= 0; i--) out.push(Number((r.id >> BigInt(8 * i)) & 0xffn));
      if (r.ins.length > 255 || r.nOuts > 255) throw new Error('REF pins > 255');
      out.push(r.ins.length, r.nOuts);
      r.ins.forEach((i) => u24(out, i));
    }
  }
  return Uint8Array.from(out);
}

export function decode(b: Uint8Array): Rec[] {
  const recs: Rec[] = [];
  const rd24 = (p: number) => (b[p] << 16) | (b[p + 1] << 8) | b[p + 2];
  let p = 0;
  while (p < b.length) {
    const op = b[p];
    if (op === 0) { if (p + 7 > b.length) throw new Error('truncated'); recs.push({ op: 0, a: rd24(p + 1), b: rd24(p + 4) }); p += 7; }
    else if (op === 1) { if (p + 4 > b.length) throw new Error('truncated'); recs.push({ op: 1, d: rd24(p + 1) }); p += 4; }
    else if (op === 2) {
      if (p + 31 > b.length) throw new Error('truncated');
      const cpu = ('0x' + Array.from(b.slice(p + 1, p + 21)).map((x) => x.toString(16).padStart(2, '0')).join('')) as `0x${string}`;
      let id = 0n; for (let i = 0; i < 8; i++) id = (id << 8n) | BigInt(b[p + 21 + i]);
      const nIns = b[p + 29], nOuts = b[p + 30];
      if (p + 31 + 3 * nIns > b.length) throw new Error('truncated');
      const ins = Array.from({ length: nIns }, (_, k) => rd24(p + 31 + 3 * k));
      recs.push({ op: 2, cpu, id, ins, nOuts }); p += 31 + 3 * nIns;
    } else throw new Error(`bad opcode ${op} at ${p}`);
  }
  return recs;
}

export function stateSize(c: Circuit, resolve: Resolver): number {
  let n = 0;
  for (const r of c.recs) n += r.op === 1 ? 1 : r.op === 2 ? stateSize(resolve(r.cpu, r.id), resolve) : 0;
  return n;
}

export function beat(c: Circuit, state: number[], inputs: number[], resolve: Resolver): { newState: number[]; outputs: number[] } {
  const s: number[] = [0, 1, ...Array.from({ length: c.nIn }, (_, i) => (inputs[i] ?? 0) & 1)];
  const nState = stateSize(c, resolve);
  const newState = new Array<number>(nState).fill(0);
  const fix: Array<[number, number]> = [];
  let sp = 0;
  for (const r of c.recs) {
    if (r.op === 0) {
      if (r.a >= s.length || r.b >= s.length) throw new Error('NAND: future signal');
      s.push(1 - (s[r.a] & s[r.b]));
    } else if (r.op === 1) {
      s.push((state[sp] ?? 0) & 1); fix.push([sp, r.d]); sp++;
    } else {
      const sub = resolve(r.cpu, r.id);
      if (sub.nIn !== r.ins.length || sub.nOut !== r.nOuts) throw new Error('REF: pin mismatch');
      const n = stateSize(sub, resolve);
      const res = beat(sub, state.slice(sp, sp + n), r.ins.map((i) => s[i]), resolve);
      s.push(...res.outputs);
      for (let k = 0; k < n; k++) newState[sp + k] = res.newState[k];
      sp += n;
    }
  }
  for (const [k, d] of fix) { if (d >= s.length) throw new Error('LATCH d out of range'); newState[k] = s[d]; }
  if (s.length < 2 + c.nIn + c.nOut) throw new Error('too few signals for outputs');
  return { newState, outputs: s.slice(s.length - c.nOut) };
}

export const pack = (bits: number[]): Uint8Array => {
  const out = new Uint8Array(Math.ceil(bits.length / 8));
  bits.forEach((v, i) => { if (v & 1) out[i >> 3] |= 1 << (i & 7); });
  return out;
};
export const unpack = (b: Uint8Array, n: number): number[] =>
  Array.from({ length: n }, (_, i) => ((b[i >> 3] ?? 0) >> (i & 7)) & 1);

/** Well-formedness per TAP-02 section 3 (conditions 1 to 5 and 8; REF conditions need a resolver). */
export function validate(c: Circuit, resolve?: Resolver): void {
  if (c.nIn < 0 || c.nIn > 65536) throw new Error('too many pins');
  if (c.nOut < 1 || c.nOut > 65536) throw new Error('no outputs');
  let S = 2 + c.nIn;
  for (const r of c.recs) {
    if (r.op === 0) { if (r.a >= S || r.b >= S) throw new Error('NAND: future signal'); S += 1; }
    else if (r.op === 1) S += 1;
    else {
      for (const i of r.ins) if (i >= S) throw new Error('REF: future signal');
      if (!resolve) throw new Error('REF: target not a registered CPU');
      const sub = resolve(r.cpu, r.id);
      if (sub.nIn !== r.ins.length || sub.nOut !== r.nOuts) throw new Error('REF: pin mismatch');
      S += r.nOuts;
    }
  }
  if (2 + c.nIn + c.nOut > S) throw new Error('too few signals for outputs');
  for (const r of c.recs) if (r.op === 1 && r.d >= S) throw new Error('LATCH d out of range');
  if (S > 1 << 24) throw new Error('size overflow');
}

export const toHex = (b: Uint8Array): `0x${string}` => ('0x' + Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')) as `0x${string}`;
export const fromHex = (h: string): Uint8Array => {
  const s = h.startsWith('0x') ? h.slice(2) : h;
  return Uint8Array.from({ length: s.length / 2 }, (_, i) => parseInt(s.slice(2 * i, 2 * i + 2), 16));
};

/** Gate counts of a circuit without REF (NAND + LATCH records). */
export const counts = (recs: Rec[]) => ({
  nand: recs.filter((r) => r.op === 0).length,
  latch: recs.filter((r) => r.op === 1).length,
  ref: recs.filter((r) => r.op === 2).length,
});
