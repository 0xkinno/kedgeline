// Fallback translator for text that the components assemble from many fragments (maps, labels, mixed text).
// It swaps exact text nodes found in the zh dictionary or matching a pattern, remembers the English original, and restores it on switching back.
import { zh, zhPatterns } from './zh';
import { getLang } from './index';
const orig = new Map<Text, string>();
const skip = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE']);
function conv(raw: string): string | null {
  const t = raw.trim(); if (!t) return null;
  const hit = zh[t]; if (hit) return raw.replace(t, hit);
  for (const [re, to] of zhPatterns) { if (re.test(t)) return raw.replace(t, t.replace(re, to)); }
  return null;
}
function pass(root: Node) {
  const lang = getLang();
  if (lang === 'en') { for (const [n, o] of orig) { if (n.isConnected) { if (n.nodeValue !== o) n.nodeValue = o; } orig.delete(n); } return; }
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n: Text | null;
  while ((n = w.nextNode() as Text | null)) {
    const p = n.parentElement; if (!p || skip.has(p.tagName)) continue;
    const prev = orig.get(n); const cur = n.nodeValue ?? '';
    const base = prev !== undefined && conv(prev) === cur ? prev : cur;
    const out = conv(base);
    if (out !== null && out !== cur) { orig.set(n, base); n.nodeValue = out; }
  }
  for (const n of orig.keys()) if (!n.isConnected) orig.delete(n);
}
let raf = 0, busy = false;
const schedule = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; busy = true; pass(document.getElementById('root') ?? document.body); busy = false; }); };
export function startDomTranslator() {
  new MutationObserver(() => { if (!busy) schedule(); }).observe(document.body, { childList: true, characterData: true, subtree: true });
  window.addEventListener('kedgeline-lang', schedule); schedule();
}
