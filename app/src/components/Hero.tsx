import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useReducedMotion, useTransform, type MotionValue } from 'motion/react';
import { Plate } from './ui';
import { F, DEP } from '../lib/data';
import { nf } from '../lib/data';

/** The hand-drawn scene: chart grid, chip die in three-quarter view, mooring lines to a ship at anchor. */
function Scene({ lit, dim = false }: { lit: boolean; dim?: boolean }) {
  return (
    <svg viewBox="0 0 640 520" className="absolute inset-0 h-full w-full" style={{ opacity: dim ? 0.4 : 1 }} aria-hidden="true">
      <defs>
        <radialGradient id="hz" cx="50%" cy="100%" r="70%"><stop offset="0" stopColor="#FF5B1A" stopOpacity=".38" /><stop offset=".5" stopColor="#6B4CF6" stopOpacity=".22" /><stop offset="1" stopColor="#6B4CF6" stopOpacity="0" /></radialGradient>
        <radialGradient id="latchGlow"><stop offset="0" stopColor="#FF5B1A" stopOpacity=".95" /><stop offset="1" stopColor="#FF5B1A" stopOpacity="0" /></radialGradient>
        <linearGradient id="dieTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3a2f86" /><stop offset="1" stopColor="#241d4f" /></linearGradient>
      </defs>
      <rect width="640" height="520" fill="url(#hz)" />
      <g stroke="#ECE9E2" strokeOpacity=".10" strokeWidth="1">{Array.from({ length: 21 }).map((_, i) => <line key={'v' + i} x1={i * 32} y1="0" x2={i * 32} y2="520" />)}{Array.from({ length: 17 }).map((_, i) => <line key={'h' + i} x1="0" y1={i * 32} x2="640" y2={i * 32} />)}</g>
      <g fill="none" stroke="#ECE9E2" strokeOpacity=".22" strokeWidth="1"><path d="M0 410C90 392 160 430 250 412S420 380 520 405S610 420 640 410" /><path d="M0 440C100 424 170 458 260 442S430 414 530 436S615 448 640 440" /><path d="M0 470C110 456 180 486 270 472S440 448 540 466S620 476 640 470" /></g>
      <g transform="translate(560 120)" fill="none" stroke="#ECE9E2" strokeOpacity=".5" strokeWidth="1.4"><circle r="9" /><path d="M0-9V9M-6-2H6M-9 3C-7 8 7 8 9 3" /></g>
      <text x="24" y="506" fontFamily="Martian Mono Variable, monospace" fontSize="9" letterSpacing="1.4" fill="#ECE9E2" fillOpacity=".55">25°07'N 56°21'E · ANCHORAGE</text>
      {/* mooring lines from the die pins to the ship */}
      <g stroke="#CFC5FF" strokeOpacity=".55" strokeWidth="1.2" fill="none">
        {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${250 + i * 16} ${272 + i * 8}C${232 + i * 8} ${346} ${150 + i * 14} ${370} ${112 + i * 28} ${392}`} />)}
      </g>
      {/* die in three-quarter view */}
      <g transform="translate(180 120)">
        <polygon points="0,110 150,170 330,100 180,40" fill="#120f22" stroke="#6B4CF6" strokeOpacity=".6" />
        <polygon points="0,110 150,170 150,196 0,136" fill="#171231" stroke="#6B4CF6" strokeOpacity=".5" />
        <polygon points="150,170 330,100 330,126 150,196" fill="#0f0c1d" stroke="#6B4CF6" strokeOpacity=".5" />
        <polygon points="14,110 152,163 316,100 178,48" fill="url(#dieTop)" />
        <g transform="matrix(164 -62 138 53 14 110)">
          {Array.from({ length: 6 }).map((_, r) => Array.from({ length: 9 }).map((__, c) => {
            if (r === 3 && c === 4) return null;
            const k = r * 9 + c;
            return <rect key={k} x={(c + 0.14) / 9} y={(r + 0.14) / 6} width={0.72 / 9} height={0.72 / 6} rx="0.012" fill={k % 7 === 0 ? '#8B73FF' : '#4a3f9a'} opacity={k % 5 === 0 ? 0.95 : 0.55} />;
          }))}
        </g>
        <g transform="translate(160 104)">
          <circle r="42" fill="url(#latchGlow)" opacity={lit ? 1 : 0} style={{ transition: 'opacity .6s' }} />
          <polygon points="-24,0 0,-12 24,0 0,12" fill={lit ? '#FF5B1A' : '#6B4CF6'} stroke="#fff" strokeOpacity=".7" style={{ transition: 'fill .5s' }} />
          <text y="30" textAnchor="middle" fontFamily="Martian Mono Variable, monospace" fontSize="8" letterSpacing="1.2" fill="#ECE9E2">LATCH A</text>
        </g>
      </g>
      {/* ship at anchor, port side */}
      <g transform="translate(40 392)">
        <path d="M0 24H228L206 50H26Z" fill="#0e0b18" stroke="#ECE9E2" strokeOpacity=".4" />
        <rect x="20" y="8" width="150" height="16" fill="#1b1730" stroke="#ECE9E2" strokeOpacity=".3" />
        <rect x="150" y="-14" width="42" height="38" fill="#241f3e" stroke="#ECE9E2" strokeOpacity=".35" />
        <rect x="160" y="-8" width="22" height="8" fill="#ECE9E2" opacity=".35" />
        <path d="M60 8V-6M100 8V-6" stroke="#ECE9E2" strokeOpacity=".4" />
        {[168, 176, 184, 192].map((x) => <circle key={x} cx={x - 2} cy="12" r="2.2" fill="#FF8A4D" opacity=".95" />)}
        {[40, 62, 84, 106, 128].map((x) => <circle key={x} cx={x} cy="34" r="2" fill="#FF8A4D" opacity=".85" />)}
        <path d="M-6 56C40 62 90 52 140 58S210 54 240 58" stroke="#CFC5FF" strokeOpacity=".35" fill="none" />
      </g>
    </svg>
  );
}

type PlateDef = { key: string; x: number; y: number; w: number; depth: number; tone: 'lamp' | 'flare'; node: React.ReactNode };

export function HeroArt() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false);
  const [scale, setScale] = useState(1);
  const [tick, setTick] = useState(reduce ? 60 : 56);
  const lit = tick >= 60;
  const px = useMotionValue(0), py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 80, damping: 18 }), sy = useSpring(py, { stiffness: 80, damping: 18 });

  useEffect(() => {
    const el = ref.current; if (!el) return;
    const measure = () => { const w = el.clientWidth; const n = w < 560; setNarrow(n); setScale(Math.min(1, w / (n ? 400 : 640))); };
    measure(); const ro = new ResizeObserver(measure); ro.observe(el); return () => ro.disconnect();
  }, []);
  // the signature motion plays once: 57, 58, 59, 60, then the latch lights
  useEffect(() => {
    if (reduce) { setTick(60); return; }
    let t = 56; const id = window.setInterval(() => { t += 1; setTick(t); if (t >= 60) window.clearInterval(id); }, 900);
    return () => window.clearInterval(id);
  }, [reduce]);

  const stageW = narrow ? 400 : 640, stageH = narrow ? 410 : 520;
  const vessel = DEP?.vessels?.find((v: any) => v.key === 'tern1')?.name ?? 'MV Quiet Tern';
  const plates: PlateDef[] = narrow ? [
    { key: 'berth', x: 14, y: 14, w: 214, depth: 6, tone: 'lamp', node: <BerthCard vessel={vessel} lit={lit} /> },
    { key: 'flare', x: 196, y: 138, w: 190, depth: 12, tone: 'flare', node: <FlareReadout tick={tick} lit={lit} /> },
    { key: 'proof', x: 40, y: 292, w: 232, depth: 18, tone: 'lamp', node: <ProofCard /> },
  ] : [
    { key: 'berth', x: 12, y: 18, w: 232, depth: 8, tone: 'lamp', node: <BerthCard vessel={vessel} lit={lit} /> },
    { key: 'ledger', x: 392, y: 24, w: 232, depth: 14, tone: 'lamp', node: <Ledger /> },
    { key: 'flare', x: 372, y: 196, w: 244, depth: 20, tone: 'flare', node: <FlareReadout tick={tick} lit={lit} /> },
    { key: 'notice', x: 268, y: 336, w: 244, depth: 26, tone: 'lamp', node: <Notice vessel={vessel} /> },
    { key: 'proof', x: 18, y: 270, w: 220, depth: 32, tone: 'flare', node: <ProofCard /> },
  ];
  return (
    <div ref={ref} className="relative w-full" style={{ height: stageH * scale }}
      onPointerMove={(e) => { if (reduce) return; const r = e.currentTarget.getBoundingClientRect(); px.set(((e.clientX - r.left) / r.width - 0.5) * 2); py.set(((e.clientY - r.top) / r.height - 0.5) * 2); }}
      onPointerLeave={() => { px.set(0); py.set(0); }}>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: stageW, height: stageH, transform: `scale(${scale})` }}>
        <div className="absolute inset-0 overflow-hidden rounded-[18px]"><div style={{ width: 640, height: 520, transform: narrow ? `scale(${400 / 640}, ${410 / 520})` : undefined, transformOrigin: 'top left', position: 'relative' }}><Scene lit={lit} dim={narrow} /></div></div>
        {plates.map((p) => <Floating key={p.key} p={p} sx={sx} sy={sy} reduce={!!reduce} />)}
      </div>
    </div>
  );
}
function Floating({ p, sx, sy, reduce }: { p: PlateDef; sx: MotionValue<number>; sy: MotionValue<number>; reduce: boolean }) {
  const x = useTransform(sx, (v) => (reduce ? 0 : v * p.depth)); const y = useTransform(sy, (v) => (reduce ? 0 : v * p.depth * 0.6));
  return <motion.div style={{ position: 'absolute', left: p.x, top: p.y, width: p.w, x, y }}><Plate tone={p.tone}>{p.node}</Plate></motion.div>;
}

const Row = ({ k, v }: { k: string; v: React.ReactNode }) => <div className="flex items-baseline justify-between gap-2"><span className="label text-[9.5px]! text-ink/60">{k}</span><span className="num text-[12px]">{v}</span></div>;
function BerthCard({ vessel, lit }: { vessel: string; lit: boolean }) {
  return (
    <div className="p-3.5">
      <div className="flex items-center gap-2.5">
        <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="17" r="15" fill="#17141F" /><circle cx="17" cy="17" r="11" fill="#FFB27F" /><circle cx="17" cy="17" r="11" fill="none" stroke="#9A7A3E" strokeWidth="2" /></svg>
        <div className="min-w-0"><div className="label text-[9.5px]! text-brass">Berth 2 · Wiper</div><div className="truncate text-[13px] font-semibold">{vessel}</div></div>
      </div>
      <div className="mt-3 h-2.5 rounded-full bg-ink/10 overflow-hidden"><div className="h-full rounded-full transition-[width] duration-1000" style={{ width: lit ? '100%' : '100%', background: lit ? '#FF5B1A' : '#0E7C66' }} /></div>
      <div className="mt-1.5 flex justify-between"><span className="num text-[12px]">4 / 4 months on board</span><span className="label text-[9.5px]!" style={{ color: lit ? '#a83a00' : '#0E7C66' }}>{lit ? 'Released' : 'Held'}</span></div>
    </div>
  );
}
function Ledger() {
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S']; const missing = 4;
  return (
    <div className="p-3.5">
      <div className="label text-[9.5px]! text-brass mb-2">Wage ledger · last 7 days</div>
      <div className="grid grid-cols-7 gap-1">{days.map((d, i) => <div key={i} className="text-center"><div className={`mx-auto grid h-7 w-7 place-items-center rounded-md border ${i === missing ? 'border-mayday/60 text-mayday' : 'border-signal/50 text-signal'}`} aria-label={i === missing ? `${d}: missed` : `${d}: paid`}>{i === missing ? '×' : '✓'}</div><div className="label text-[9px]! text-ink/55 mt-0.5">{d}</div></div>)}</div>
      <Row k="Day wage" v="0.01 USD₮0" />
    </div>
  );
}
function FlareReadout({ tick, lit }: { tick: number; lit: boolean }) {
  return (
    <div className="p-3.5" style={{ background: lit ? 'rgba(255,91,26,.07)' : undefined }}>
      <div className="label text-[9.5px]! text-brass mb-1">Flare chip readout</div>
      <div className="flex items-end justify-between"><div><span className="num text-[30px] leading-none font-semibold" aria-live="polite">{tick}</span><span className="num text-[13px] text-ink/60"> / 60</span></div>
        <span className={`pill ${lit ? 'lit bloom' : 'notobs'}`}>{lit ? 'LIT' : 'COUNTING'}</span></div>
      <div className="label text-[9.5px]! mt-1 text-ink/65">Unpaid days</div>
    </div>
  );
}
function Notice({ vessel }: { vessel: string }) {
  return (
    <div className="p-3.5">
      <div className="label text-[9.5px]! text-brass mb-1.5">Harbour notice · TapeSend</div>
      <Row k="From" v={`harbour #${DEP?.circuits?.harbour?.id ?? '10'}`} /><Row k="To" v="berth 2" />
      <p className="mt-1.5 text-[12.5px] leading-[18px] font-medium">Guarantee released. Abandonment rule met on {vessel}.</p>
    </div>
  );
}
function ProofCard() {
  return (
    <div className="p-3.5">
      <div className="label text-[9.5px]! text-brass mb-1">Chip proof</div>
      <div className="num text-[17px] font-semibold">{nf(F.proof.transitions.matched)} / {nf(F.proof.transitions.total)}</div>
      <div className="text-[12px] text-ink/70">transitions match X Layer</div>
    </div>
  );
}
