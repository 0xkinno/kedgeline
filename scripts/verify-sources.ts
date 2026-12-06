// Fetch each source page and report whether the quoted sentence is still on it. Used by tests/sources.test.ts when SOURCES_LIVE=1.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const d = JSON.parse(readFileSync('data/sources.json', 'utf8'));
const norm = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').toLowerCase();
const cache = new Map<string, string>();
let bad = 0;
for (const f of d.facts) {
  if (!cache.has(f.source)) {
    const buf = execFileSync('curl', ['-sL', '-m', '60', '-A', 'Mozilla/5.0', f.source], { maxBuffer: 1 << 28 });
    let t: string;
    if (buf.subarray(0, 4).toString() === '%PDF') { t = execFileSync('pdftotext', ['-', '-'], { input: buf, maxBuffer: 1 << 28 }).toString(); } else t = buf.toString('utf8');
    cache.set(f.source, norm(t));
  }
  const ok = cache.get(f.source)!.includes(norm(f.quote));
  console.log(ok ? 'OK ' : 'BAD', f.id);
  if (!ok) bad++;
}
process.exit(bad ? 1 : 0);
