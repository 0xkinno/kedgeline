// Layout matrix: 9 viewports x routes. Checks horizontal scroll, clipped/overlapping hero parts, tap targets, fonts, console errors.
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE ?? 'http://127.0.0.1:4173';
const ROUTES = (process.env.ROUTES ?? '/,/voyage,/chip,/proof,/cases,/docs,/fleet,/berth/2/0,/family/2/0,/statement/2/0').split(',');
const VPS = [[360, 740], [390, 844], [430, 932], [768, 1024], [834, 1112], [1024, 768], [1280, 800], [1440, 900], [1920, 1080]];
const OUT = process.env.OUT ?? 'docs/screens/qa';
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch(); let bad = 0; const report = [];
  for (const [w, h] of VPS) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    if (process.env.UI_LANG) await ctx.addInitScript((l) => localStorage.setItem('kedgeline.lang', l), process.env.UI_LANG);
    for (const r of ROUTES) {
      const p = await ctx.newPage(); const errs = [];
      p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push(String(e)));
      const external = []; p.on('request', (q) => { const u = q.url(); if (!u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:') && !/127\.0\.0\.1:8545|rpc\.xlayer|drpc|xlayerrpc/.test(u)) external.push(u); });
      await p.goto(`${BASE}/#${r}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(700);
      const res = await p.evaluate(() => {
        const out = { hscroll: document.documentElement.scrollWidth - window.innerWidth, small: [], fonts: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')), overflow: [] };
        const vw = window.innerWidth;
        for (const el of document.querySelectorAll('a,button,input,select,textarea,summary')) {
          const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue; const rc = el.getBoundingClientRect(); if (rc.width === 0 || rc.height === 0) continue;
          if (el.closest('.sr-only') || el.classList.contains('skip')) continue;
          if (el.tagName === 'A' && !el.classList.contains('btn') && cs.display === 'inline') continue; // inline text links in prose
          if (!el.classList.contains('btn') && (el.tagName !== 'BUTTON' || el.classList.contains('link-lamp')) && rc.height >= 24) continue; // WCAG 2.2 AA minimum for text-link targets
          if (rc.height < 42.5 && !(el.type === 'checkbox' || el.type === 'radio')) out.small.push(`${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24)}" ${Math.round(rc.width)}x${Math.round(rc.height)}`);
        }
        for (const el of document.querySelectorAll('main *, section *')) { const rc = el.getBoundingClientRect(); if (rc.width > 0 && rc.right > vw + 2 && !el.closest('.scroll-x') && !el.closest('[aria-hidden=true],[aria-hidden]') && !el.closest('svg') && getComputedStyle(el).position !== 'fixed') { out.overflow.push(el.tagName.toLowerCase() + '.' + String(el.className).slice(0, 30)); if (out.overflow.length > 4) break; } }
        // hero: headline must not intersect the art stage
        const hl = document.querySelector('#h'); const plates = document.querySelectorAll('section[aria-labelledby=h] .plate');
        if (hl) { const a = hl.getBoundingClientRect(); out.heroOverlap = [...plates].some((pl) => { const c = pl.getBoundingClientRect(); return !(a.right <= c.left || c.right <= a.left || a.bottom <= c.top || c.bottom <= a.top); }); }
        return out;
      });
      const issues = [];
      if (res.hscroll > 1) issues.push(`h-scroll ${res.hscroll}px`);
      if (res.small.length) issues.push(`small targets: ${res.small.slice(0, 4).join('; ')}`);
      if (res.overflow.length) issues.push(`overflow: ${res.overflow.join(', ')}`);
      if (res.heroOverlap) issues.push('hero headline overlaps a card');
      if (errs.length) issues.push(`console: ${errs[0].slice(0, 140)}`);
      if (external.length) issues.push(`external request: ${external[0]}`);
      if (!['Newsreader Variable', 'Schibsted Grotesk Variable', 'Martian Mono Variable'].every((f) => res.fonts.includes(f)) && r === '/') issues.push(`fonts loaded: ${res.fonts.join(',')}`);
      const name = `${r.replace(/\//g, '_') || '_'}-${w}.png`;
      if (process.env.SHOTS !== '0') await p.screenshot({ path: `${OUT}/${name}`, fullPage: r === '/' || process.env.FULL === '1' });
      if (issues.length) { bad++; report.push(`${w}px ${r}: ${issues.join(' | ')}`); }
      await p.close();
    }
    await ctx.close();
  }
  await b.close();
  console.log(report.join('\n') || 'layout matrix clean'); console.log(`${bad} page/viewport combinations with issues`);
  process.exit(bad ? 1 : 0);
})();
