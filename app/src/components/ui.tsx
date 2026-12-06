import { motion, useMotionValue, useMotionTemplate, useReducedMotion } from 'motion/react';
import type { ReactNode, CSSProperties } from 'react';
import { explorer, short } from '../lib/data';

export function Plate({ tone = 'lamp', children, className = '', dark = false, style, id }: { tone?: 'lamp' | 'flare'; children: ReactNode; className?: string; dark?: boolean; style?: CSSProperties; id?: string }) {
  const x = useMotionValue(-300), y = useMotionValue(-300);
  const reduce = useReducedMotion();
  const color = tone === 'flare' ? 'rgba(255,91,26,.22)' : 'rgba(107,76,246,.20)';
  const bg = useMotionTemplate`radial-gradient(260px circle at ${x}px ${y}px, ${color}, transparent 70%)`;
  return (
    <motion.div id={id} className={`plate ${dark ? 'dark' : ''} ${className}`} style={style}
      onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); x.set(e.clientX - r.left); y.set(e.clientY - r.top); }}
      onPointerLeave={() => { x.set(-300); y.set(-300); }}
      onFocusCapture={(e) => { const r = e.currentTarget.getBoundingClientRect(); x.set(r.width / 2); y.set(r.height / 2); }}
      onBlurCapture={() => { x.set(-300); y.set(-300); }}
      whileHover={reduce ? undefined : { y: -2 }} transition={{ type: 'spring', stiffness: 300, damping: 26 }}>
      <motion.div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: bg }} />
      <span className="tick tl" /><span className="tick tr" /><span className="tick bl" /><span className="tick br" />
      <div className="relative">{children}</div>
    </motion.div>
  );
}

export type Verdict = 'observed' | 'review' | 'notobs' | 'refused' | 'lit';
const VT: Record<Verdict, string> = { observed: 'OBSERVED', review: 'REVIEW', notobs: 'NOT OBSERVED', refused: 'REFUSED', lit: 'LIT' };
export const Pill = ({ v, children }: { v: Verdict; children?: ReactNode }) => <span className={`pill ${v}`}>{children ?? VT[v]}</span>;

export const Section = ({ n, title, children, id }: { n: string; title: string; children?: ReactNode; id?: string }) => (
  <div id={id} className="mb-6"><div className="section-mark mb-2">{n} · {title}</div>{children}</div>
);

export const TxLink = ({ hash, label }: { hash: string; label?: string }) => (
  <a className="link-lamp num text-[13px]" href={explorer.tx(hash)} target="_blank" rel="noreferrer noopener">{label ?? short(hash, 6)}</a>
);
export const AddrLink = ({ a, label }: { a: string; label?: string }) => (
  <a className="link-lamp num mono-wrap text-[13px]" href={explorer.addr(a)} target="_blank" rel="noreferrer noopener">{label ?? short(a, 5)}</a>
);

export const Page = ({ children, wide = false }: { children: ReactNode; wide?: boolean }) => (
  <main id="main" className={`mx-auto w-full px-5 pb-24 pt-32 print-page ${wide ? 'max-w-[1280px]' : 'max-w-[1120px]'}`}>{children}</main>
);
export const H1 = ({ children }: { children: ReactNode }) => <h1 className="text-[40px] sm:text-[56px] mb-3">{children}</h1>;
export const Lede = ({ children }: { children: ReactNode }) => <p className="max-w-[62ch] text-[18px] leading-[28px] text-ink/80 mb-8">{children}</p>;

export function Meter({ value, max, tone = 'signal', label }: { value: number; max: number; tone?: 'signal' | 'flare' | 'lamp'; label: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const col = tone === 'flare' ? 'bg-flare' : tone === 'lamp' ? 'bg-lamp' : 'bg-signal';
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} className="h-3 w-full rounded-full bg-ink/10 overflow-hidden">
      <div className={`h-full ${col} transition-[width] duration-700`} style={{ width: `${pct}%` }} />
    </div>
  );
}
export const Notice = ({ kind = 'info', children }: { kind?: 'info' | 'error' | 'ok'; children: ReactNode }) => (
  <div role={kind === 'error' ? 'alert' : 'status'} className={`rounded-xl border px-4 py-3 text-[14px] leading-[22px] ${kind === 'error' ? 'border-mayday/40 text-mayday bg-mayday/5' : kind === 'ok' ? 'border-signal/40 text-signal bg-signal/5' : 'border-ink/15 bg-sheet'}`}>{children}</div>
);
export const Pending = () => (
  <Plate><div className="p-6"><div className="label text-brass mb-2">Deployment pending</div><p>The Kedgeline chest is not yet recorded for this network. This page reads it from <span className="num">deployments/xlayer.json</span> as soon as it is deployed.</p></div></Plate>
);
