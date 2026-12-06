import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
const d = JSON.parse(readFileSync('data/sources.json', 'utf8'));
const digits = (v: number) => String(v);
describe('sourced problem table', () => {
  it('has a retrieval date and facts', () => { expect(d.retrieved).toMatch(/^\d{4}-\d{2}-\d{2}$/); expect(d.facts.length).toBeGreaterThanOrEqual(10); });
  for (const f of d.facts) {
    it(`${f.id}: quote carries the figure and a https source`, () => {
      expect(f.source).toMatch(/^https:\/\//);
      const q: string = f.quote.toLowerCase();
      const words: Record<number, string> = { 2: 'two', 4: 'four', 8: 'eight', 32: '32' };
      const v = f.value as number;
      const forms = [digits(v), v.toLocaleString('en-US'), String(v / 1e6), words[v]].filter(Boolean) as string[];
      expect(forms.some((s) => q.includes(s.toLowerCase())), `${f.id} value ${v} not in quote`).toBe(true);
    });
  }
});
