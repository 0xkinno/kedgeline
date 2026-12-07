// README and docs screenshots from the fork build (real chain reads), device scale 2.
const { chromium } = require('playwright');
const BASE = process.env.BASE ?? 'http://127.0.0.1:4174';
(async () => {
  const b = await chromium.launch();
  const shots = [['landing', '/', 1440, 900, false], ['voyage', '/voyage', 1440, 900, false], ['berth', '/berth/2/0', 1440, 900, false], ['chip', '/chip', 1440, 900, false], ['proof', '/proof', 1440, 900, false]]; // the four gallery shots share one size
  for (const [name, route, w, h, mobile] of shots) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile });
    const p = await ctx.newPage(); await p.goto(`${BASE}/#${route}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(name === 'landing' ? 4500 : 2500);
    await p.screenshot({ path: `docs/screens/${name}.png`, fullPage: false }); await ctx.close();
  }
  await b.close();
})();
