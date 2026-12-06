import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { beat, decode, encode, fromHex, pack, unpack, toHex, validate, stateSize, type Circuit } from '../src/core/tap02';
import { compileFlare, flareModel, TH, HALF } from '../src/chips/flare';
import { compileGangway, gangwayModel } from '../src/chips/gangway';
import { compileBerth } from '../src/chips/berth';

const noRef = () => { throw new Error('no refs'); };

describe('TAP-02 official vectors', () => {
  const v = JSON.parse(readFileSync('third_party/tap-02/vectors.json', 'utf8'));
  for (const c of v.valid) {
    it(`valid: ${c.name}`, () => {
      const refs = new Map<string, Circuit>();
      for (const r of c.refs) refs.set(`${r.cpu.toLowerCase()}:${r.id}`, { nIn: r.nIn, nOut: r.nOut, recs: decode(fromHex(r.netlist)) });
      const resolve = (cpu: string, id: bigint) => { const x = refs.get(`${cpu.toLowerCase()}:${id}`); if (!x) throw new Error('REF: target not a registered CPU'); return x; };
      const circ: Circuit = { nIn: c.nIn, nOut: c.nOut, recs: decode(fromHex(c.netlist)) };
      expect(toHex(encode(circ.recs))).toBe(c.netlist);
      validate(circ, resolve);
      expect(stateSize(circ, resolve)).toBe(c.nState);
      for (const row of c.truthTable ?? []) {
        const r = beat(circ, [], unpack(fromHex(row.inputs), c.nIn), resolve);
        expect(toHex(pack(r.outputs))).toBe('0x' + row.outputs);
      }
      if (c.beats) {
        let st = new Array(c.nState).fill(0);
        for (const b of c.beats) {
          const r = beat(circ, st, unpack(fromHex(b.inputs), c.nIn), resolve);
          expect(toHex(pack(r.outputs))).toBe('0x' + b.outputs);
          st = r.newState;
          if (b.newState !== undefined) expect(toHex(pack(st))).toBe('0x' + b.newState);
        }
      }
    });
  }
  it('ill-formed netlists are rejected', () => {
    for (const c of v.illFormed) {
      const refs = new Map<string, Circuit>();
      for (const r of c.refs ?? []) refs.set(`${r.cpu.toLowerCase()}:${r.id}`, { nIn: r.nIn, nOut: r.nOut, recs: decode(fromHex(r.netlist)) });
      const resolve = (cpu: string, id: bigint) => { const x = refs.get(`${cpu.toLowerCase()}:${id}`); if (!x) throw new Error('REF: target not a registered CPU'); return x; };
      const reject = () => { const circ = { nIn: c.nIn, nOut: c.nOut, recs: decode(fromHex(c.netlist)) }; validate(circ, c.name.includes('not_registered') ? noRef : resolve); };
      expect(reject, c.name).toThrow();
    }
  });
});

describe('Flare chip', () => {
  const circ = compileFlare();
  it('is well-formed with the stated shape', () => {
    validate(circ);
    expect(circ.nIn).toBe(8); expect(circ.nOut).toBe(6);
    expect(stateSize(circ, noRef)).toBe(7);
    expect(decode(encode(circ.recs))).toEqual(circ.recs);
  });
  it('matches the model on all 32,768 transitions', () => {
    let n = 0;
    for (let s = 0; s < 128; s++) for (let i = 0; i < 256; i++) {
      const r = beat(circ, unpack(Uint8Array.of(s), 7), unpack(Uint8Array.of(i), 8), noRef);
      const m = flareModel(s, i);
      expect(pack(r.newState)[0]).toBe(m.state);
      expect(pack(r.outputs)[0]).toBe(m.out);
      n++;
    }
    expect(n).toBe(32768);
  });
  it('has no code for a threshold above 60 days', () => { expect(Math.max(...TH)).toBe(60); expect(HALF[0]).toBe(30); });
  it('latch never unlights: no input sequence clears bit 6', () => {
    for (let s = 64; s < 128; s++) for (let i = 0; i < 256; i++) expect(flareModel(s, i).state & 64).toBe(64);
  });
  it('RELEASE fires only on the rising edge', () => {
    for (let s = 64; s < 128; s++) for (let i = 0; i < 256; i++) expect((flareModel(s, i).out >> 3) & 1).toBe(0);
  });
  it('day 60 lights with the default threshold and not before', () => {
    let st = 0; let lit = -1;
    for (let d = 1; d <= 70; d++) { const m = flareModel(st, 0b101); st = m.state; if ((m.out >> 3) & 1) { lit = d; break; } }
    expect(lit).toBe(60);
  });
});

describe('Gangway chip', () => {
  const circ = compileGangway();
  it('matches the model on all 64 inputs', () => {
    validate(circ);
    for (let i = 0; i < 64; i++) {
      const r = beat(circ, [], unpack(Uint8Array.of(i), 6), noRef);
      expect(pack(r.outputs)[0]).toBe(gangwayModel(i));
    }
  });
  it('signs on only when every condition holds', () => { const ok = 0b111011; expect(gangwayModel(ok) & 1).toBe(1); for (let i = 0; i < 64; i++) if (i !== ok) expect(gangwayModel(i) & 1).toBe(0); });
});

describe('Berth chip', () => {
  it('is one NAND', () => { const c = compileBerth(); validate(c); expect(toHex(encode(c.recs))).toBe('0x00000002000002'); });
});
