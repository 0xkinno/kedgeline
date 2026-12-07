// WCAG 2.2 AA with axe-core on every route, 3 viewports, both languages. AXE_PATH points to axe.min.js. Writes data/axe-report.json.
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE ?? 'http://127.0.0.1:4173';
const AXE = fs.readFileSync(process.env.AXE_PATH ?? require.resolve('axe-core/axe.min.js'), 'utf8');
const ROUTES = (process.env.ROUTES ?? '/,/voyage,/chip,/proof,/cases,/docs,/fleet,/berth/2/0,/family/2/0,/statement/2/0').split(',');
const VPS = [[390, 844], [768, 1024], [1280, 800]];
(async () => {
  const b = await chromium.launch(); const rows = []; let bad = 0;
  for (const lang of ['en', 'zh']) for (const [w, h] of VPS) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
    await ctx.addInitScript((l) => localStorage.setItem('kedgeline.lang', l), lang);
    for (const r of ROUTES) {
      const p = await ctx.newPage(); await p.goto(`${BASE}/#${r}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
      await p.evaluate(AXE);
      const res = await p.evaluate(() => axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } }).then((x) => x.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, sample: v.nodes[0].target.join(' ') + ' :: ' + (v.nodes[0].failureSummary || '').split('\n')[1] }))));
      for (const v of res) { bad++; console.log(lang, w, r, v.id, v.impact, v.n, v.sample.slice(0, 200)); }
      rows.push({ lang, w, route: r, violations: res.length }); await p.close();
    }
    await ctx.close();
  }
  fs.writeFileSync('data/axe-report.json', JSON.stringify({ at: new Date().toISOString(), tags: 'wcag2a,wcag2aa,wcag21a,wcag21aa,wcag22aa', pages: rows.length, violations: bad, rows }, null, 1));
  console.log(`axe: ${rows.length} page runs, ${bad} violations`); await b.close(); process.exit(bad ? 1 : 0);
})();
