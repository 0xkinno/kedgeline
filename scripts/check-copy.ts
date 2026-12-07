// Copy rules (design doc): no emoji, no em or en dashes, no hype words, no sample or competitor names, none of the banned word for invented stories.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
const roots = ['app/src', 'app/index.html', 'src', 'docs', 'README.md', 'TASKS.md', 'PROGRESS.md', 'MILESTONES.md', 'contracts/src', 'scripts', 'tests'];
const skip = /node_modules|generated\.json|FACTS\.json|\.png$|\.lock|package-lock|data\/|screens|check-copy\.ts|third_party/;
const exts = new Set(['.ts', '.tsx', '.css', '.html', '.md', '.sol', '.yml', '.json', '.sh', '.py', '.svg']);
const walk = (p: string, out: string[] = []) => { if (!existsSync(p) || skip.test(p)) return out; const s = statSync(p); if (s.isDirectory()) for (const f of readdirSync(p)) walk(join(p, f), out); else if (exts.has(extname(p)) || p.endsWith('.md')) out.push(p); return out; };
const files = roots.flatMap((r) => walk(r));
const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F000}-\u{1F2FF}\u{2B50}\u{2B06}\u{FE0F}]/u;
const dash = /[–—]/;
const hype = /\b(revolutionary|seamless(ly)?|cutting[- ]edge|world[- ]class|game[- ]changing|unstoppable|next[- ]gen(eration)?|disrupt(ive|ing)?|supercharge[sd]?|blazing|best[- ]in[- ]class|trustless)\b/i;
const banned = new RegExp('\\b(' + ['fiction', 'fictional', 'fictitious', 'berthright', 'gatefold', 'hashfront', 'khasi', 'voxro', 'dsrn'].join('|') + ')', 'i');
const firstScreen = /\b(infrastructure|engine|protocol|framework|pipeline|primitive|invariant)\b/i;
const alsoAllowSolEmoji = /\.sol$/;
let bad = 0;
for (const f of files) {
  const lines = readFileSync(f, 'utf8').split('\n');
  lines.forEach((l, i) => {
    const issues: string[] = [];
    if (!alsoAllowSolEmoji.test(f) && emoji.test(/X_THREAD\.md$/.test(f) ? l.replace(/\u{1F9F5}/gu, '') : l) && !/[✓✕×]/.test(l)) issues.push('emoji');
    if (dash.test(l) && !/sources\.json/.test(f)) issues.push('em or en dash');
    if (hype.test(l)) issues.push('hype word');
    if (banned.test(l)) issues.push('banned name or word');
    if ((f === 'README.md' && i < 40) && firstScreen.test(l)) issues.push('first-screen ban list');
    if (issues.length) { bad++; console.log(`${f}:${i + 1}: ${issues.join(', ')}: ${l.trim().slice(0, 110)}`); }
  });
}
console.log(bad ? `${bad} copy issues in ${files.length} files` : `copy clean across ${files.length} files`);
process.exit(bad ? 1 : 0);
