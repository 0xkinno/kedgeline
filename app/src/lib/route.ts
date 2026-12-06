import { useEffect, useState } from 'react';
export const parse = (h: string) => { const [path, q = ''] = h.replace(/^#/, '').split('?'); return { parts: path.split('/').filter(Boolean), q: new URLSearchParams(q) }; };
export function useRoute() {
  const [h, setH] = useState(window.location.hash);
  useEffect(() => { const f = () => { setH(window.location.hash); window.scrollTo(0, 0); }; window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  return parse(h);
}
export const go = (p: string) => { window.location.hash = p; };
