import type { Rec } from './tap02';
export class Net {
  readonly recs: Rec[] = [];
  private next: number;
  private memo = new Map<string, number>();
  private notOf = new Map<number, number>(); // s -> x when s = NOT x
  constructor(readonly nIn: number) { this.next = 2 + nIn; }
  in(i: number) { if (i < 0 || i >= this.nIn) throw new Error('input'); return 2 + i; }
  private raw(a: number, b: number) { this.recs.push({ op: 0, a, b }); return this.next++; }
  nand(a: number, b: number): number {
    if (a === 0 || b === 0) return 1;
    if (a === 1 && b === 1) return 0;
    if (a === 1) return this.not(b);
    if (b === 1) return this.not(a);
    if (a === b) return this.not(a);
    const [x, y] = a < b ? [a, b] : [b, a];
    const k = `${x},${y}`;
    let s = this.memo.get(k);
    if (s === undefined) { s = this.raw(x, y); this.memo.set(k, s); }
    return s;
  }
  not(a: number): number {
    if (a === 0) return 1; if (a === 1) return 0;
    const back = this.notOf.get(a); if (back !== undefined) return back;
    const k = `${a},${a}`;
    let s = this.memo.get(k);
    if (s === undefined) { s = this.raw(a, a); this.memo.set(k, s); this.notOf.set(s, a); }
    return s;
  }
  and(a: number, b: number) { return this.not(this.nand(a, b)); }
  or(a: number, b: number) { return this.nand(this.not(a), this.not(b)); }
  xor(a: number, b: number) { const n = this.nand(a, b); return this.nand(this.nand(a, n), this.nand(b, n)); }
  mux(sel: number, ifZero: number, ifOne: number) { return this.or(this.and(this.not(sel), ifZero), this.and(sel, ifOne)); }
  andN(xs: number[]) { return xs.reduce((p, x) => this.and(p, x), 1); }
  orN(xs: number[]) { return xs.reduce((p, x) => this.or(p, x), 0); }
  /** x (LSB first) >= constant K */
  geConst(x: number[], K: number): number {
    const n = x.length;
    if (K <= 0) return 1;
    if (K > (1 << n) - 1) return 0;
    const top = x[n - 1], low = x.slice(0, n - 1), w = 1 << (n - 1);
    return K >= w ? this.and(top, this.geConst(low, K - w)) : this.or(top, this.geConst(low, K));
  }
  eqConst(x: number[], K: number) { return this.andN(x.map((b, i) => ((K >> i) & 1 ? b : this.not(b)))); }
  latch(): number { this.recs.push({ op: 1, d: -1 }); return this.next++; }
  setLatch(sig: number, d: number) {
    let idx = 2 + this.nIn;
    for (const r of this.recs) {
      if (idx === sig) { if (r.op !== 1) throw new Error('not a latch'); r.d = d; return; }
      idx += r.op === 2 ? r.nOuts : 1;
    }
    throw new Error('latch not found');
  }
  ref(cpu: `0x${string}`, id: bigint, ins: number[], nOuts: number): number[] {
    this.recs.push({ op: 2, cpu, id, ins, nOuts });
    const first = this.next; this.next += nOuts;
    return Array.from({ length: nOuts }, (_, k) => first + k);
  }
  /** Outputs must be the last nOut signals, in order: emit NOTs, then NOTs of NOTs, unshared. */
  finish(outs: number[]): Rec[] {
    const inv = outs.map((o) => this.raw(o, o));
    inv.forEach((t) => this.raw(t, t));
    for (const r of this.recs) if (r.op === 1 && r.d < 0) throw new Error('latch d unset');
    return this.recs;
  }
}
