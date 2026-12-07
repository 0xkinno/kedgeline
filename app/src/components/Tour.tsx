import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { DEP } from '../lib/data';

interface Step { route: string; target: string; title: string; text: string }
const first = DEP?.vessels?.find((v: any) => v.key === 'tern1');
const STEPS: Step[] = [
  { route: '/', target: '#h', title: 'The promise', text: 'Four months of wages are locked before a sailor signs on. The numbers under the headline come from files a script wrote.' },
  { route: '/?s=how', target: '#how', title: 'Three rules', text: 'No reserve, no sign-on. Wages arrive daily. The latch lights once and the reserve is released.' },
  { route: '/?s=chip', target: '#chip', title: 'Chip lab', text: 'Move the controls and every gate of the Flare chip changes. Ask X Layer to run the same beat and compare.' },
  { route: '/voyage', target: '#main', title: 'A voyage', text: 'A finished voyage with each step tied to a transaction, then your own: sign on and watch the latch.' },
  { route: first ? `/berth/${first.id}/0` : '/fleet', target: '#main', title: 'A berth', text: 'The sailor sees the reserve on board, the unpaid days and the buttons for allotment, crew report and repatriation.' },
  { route: '/proof', target: '#main', title: 'Proof', text: 'Run the checks in your browser: two RPCs agree, the netlist hash matches, the canary beat returns the pinned answer.' },
  { route: '/cases', target: '#main', title: 'Real cases', text: 'Every abandonment case on the ITF list with a known figure, replayed through the chip.' },
];

export function Tour({ open, onClose, auto }: { open: boolean; onClose: () => void; auto: boolean }) {
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const step = STEPS[i];
  useEffect(() => { if (open) { setI(0); } }, [open]);
  useEffect(() => { if (!open) return; const want = '#' + step.route; if (window.location.hash !== want) window.location.hash = want; }, [open, i, step.route]);
  const measure = useCallback(() => { const el = document.querySelector(step.target) as HTMLElement | null; if (!el) { setRect(null); return; } const r = el.getBoundingClientRect(); setRect(r); }, [step.target]);
  useLayoutEffect(() => { if (!open) return; const t = window.setTimeout(() => { document.querySelector(step.target)?.scrollIntoView({ block: 'start' }); measure(); }, 450); return () => window.clearTimeout(t); }, [open, i, measure, step.target]);
  useEffect(() => { if (!open) return; const f = () => measure(); window.addEventListener('resize', f); window.addEventListener('scroll', f, true); return () => { window.removeEventListener('resize', f); window.removeEventListener('scroll', f, true); }; }, [open, measure]);
  const next = useCallback(() => setI((x) => Math.min(STEPS.length - 1, x + 1)), []);
  const prev = useCallback(() => setI((x) => Math.max(0, x - 1)), []);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); else if (e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); next(); } else if (e.key === 'ArrowLeft') prev(); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [open, next, prev, onClose]);
  useEffect(() => { if (!open || !auto) return; const id = window.setInterval(() => setI((x) => (x + 1) % STEPS.length), 3500); return () => window.clearInterval(id); }, [open, auto]);
  if (!open) return null;
  const pad = 8;
  const hole = rect ? { top: Math.max(8, rect.top - pad), left: Math.max(8, rect.left - pad), width: Math.min(window.innerWidth - 16, rect.width + pad * 2), height: Math.min(window.innerHeight - 16, rect.height + pad * 2) } : null;
  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="Guided tour">
      <div className="absolute inset-0" onClick={onClose} style={{ background: hole ? 'transparent' : 'rgba(23,20,31,.55)' }} />
      {hole && <div aria-hidden className="pointer-events-none absolute rounded-2xl transition-all duration-300" style={{ ...hole, boxShadow: '0 0 0 9999px rgba(23,20,31,.55), 0 0 0 2px #FF5B1A' }} />}
      <div className="plate absolute bottom-4 left-1/2 w-[calc(100%-24px)] max-w-[520px] -translate-x-1/2 p-5">
        <div className="label text-brass">Step {i + 1} of {STEPS.length}</div>
        <h2 className="mt-1 text-[26px]">{step.title}</h2>
        <p className="mt-2 text-[15px] leading-[24px] text-ink/80">{step.text}</p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <button className="btn btn-ghost btn-sm" onClick={onClose}>Close</button>
          <div className="flex gap-2"><button className="btn btn-ghost btn-sm" onClick={prev} disabled={i === 0}>Back</button><button className="btn btn-flare btn-sm" onClick={i === STEPS.length - 1 ? onClose : next}>{i === STEPS.length - 1 ? 'Done' : 'Next'}</button></div>
        </div>
        <p className="mt-2 text-[11.5px] text-ink/55">Space or arrow keys to move, Esc to close.</p>
      </div>
    </div>
  );
}
