import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useReducedMotion, useTransform, type MotionValue } from 'motion/react';
import { Plate } from './ui';
import { F, DEP } from '../lib/data';
import { nf } from '../lib/data';

const SW = 1180, SH = 800;
const CONTAINERS: [number, string][] = [[340, '#FF5B1A'], [380, '#8B73FF'], [420, '#ECE9E2'], [460, '#0E7C66'], [500, '#FF8A4D'], [540, '#6B4CF6'], [580, '#ECE9E2']];

/** Backdrop for the whole hero: chart grid, horizon glow and a faint die behind the headline. */
export function HeroBackdrop({ lit }: { lit: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden bg-[#120F1D]">
      <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(1100px 520px at 50% 0%, rgba(107,76,246,.34), transparent 70%), radial-gradient(900px 420px at 50% 100%, rgba(255,91,26,.26), transparent 72%)' }} />
      <svg className="absolute left-1/2 top-[96px] h-[720px] w-[1180px] -translate-x-1/2 opacity-[.34]" style={{ WebkitMaskImage: "radial-gradient(closest-side, #000 40%, transparent)", maskImage: "radial-gradient(closest-side, #000 40%, transparent)" }} viewBox="0 0 1180 720">
        <g stroke="#ECE9E2" strokeOpacity=".14">{Array.from({ length: 37 }).map((_, i) => <line key={'v' + i} x1={i * 32} y1="0" x2={i * 32} y2="720" />)}{Array.from({ length: 23 }).map((_, i) => <line key={"h" + i} x1="0" y1={i * 32} x2="1180" y2={i * 32} />)}</g>
      </svg>
      <div className="absolute left-1/2 top-[150px] h-[420px] w-[820px] -translate-x-1/2 rounded-full blur-3xl transition-opacity duration-700" style={{ background: 'radial-gradient(closest-side, rgba(255,91,26,.30), transparent)', opacity: lit ? 0.9 : 0.35 }} />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-[#F4F2EC]/0" />
    </div>
  );
}

/** The ship at anchor with a chip die floating above it, moored by six lines. Drawn so the ship is the focal point. */
function Scene({ lit, sx, sy, reduce, crop }: { lit: boolean; sx: MotionValue<number>; sy: MotionValue<number>; reduce: boolean; crop: boolean }) {
  const dieX = useTransform(sx, (v) => (reduce ? 0 : v * 10)), dieY = useTransform(sy, (v) => (reduce ? 0 : v * 6));
  const shipX = useTransform(sx, (v) => (reduce ? 0 : v * -8)), shipY = useTransform(sy, (v) => (reduce ? 0 : v * -3));
  const bob = reduce ? undefined : { y: [0, -4, 0, 3, 0], rotate: [0, 0.25, 0, -0.25, 0] };
  const draw = (i: number) => reduce ? {} : { initial: { pathLength: 0, opacity: 0 }, animate: { pathLength: 1, opacity: 1 }, transition: { duration: 1.3, delay: 0.9 + i * 0.09, ease: [0.22, 1, 0.36, 1] as const } };
  return (
    <svg viewBox={crop ? '290 300 600 480' : `0 0 ${SW} ${SH}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      <defs>
        <linearGradient id="hull" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a2350" /><stop offset=".55" stopColor="#15112b" /><stop offset="1" stopColor="#0a0816" /></linearGradient>
        <linearGradient id="deckhouse" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#F4F2EC" /><stop offset="1" stopColor="#CFC5FF" /></linearGradient>
        <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6B4CF6" stopOpacity=".34" /><stop offset="1" stopColor="#120F1D" stopOpacity="0" /></linearGradient>
        <linearGradient id="dieTop" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4a3da8" /><stop offset="1" stopColor="#241d4f" /></linearGradient>
        <radialGradient id="latchGlow"><stop offset="0" stopColor="#FF5B1A" stopOpacity=".95" /><stop offset="1" stopColor="#FF5B1A" stopOpacity="0" /></radialGradient>
        <radialGradient id="lamp"><stop offset="0" stopColor="#FFB27F" /><stop offset="1" stopColor="#FF5B1A" stopOpacity="0" /></radialGradient>
      </defs>
      <g transform="translate(0 330)">
      {/* sea */}
      <rect x="-300" y="392" width={SW + 600} height="128" fill="url(#sea)" style={{ WebkitMaskImage: "linear-gradient(90deg, transparent, #000 18%, #000 82%, transparent)" }} />
      {[0, 1, 2, 3].map((i) => (
        <motion.path key={i} d={`M-300 ${414 + i * 24}C-100 ${400 + i * 24} 200 ${430 + i * 24} 360 ${414 + i * 24}S600 ${398 + i * 24} 760 ${414 + i * 24}S1020 ${430 + i * 24} 1480 ${414 + i * 24}`} fill="none" stroke="#CFC5FF" strokeOpacity={0.34 - i * 0.07} strokeWidth="1.2" animate={reduce ? undefined : { x: [0, i % 2 ? -26 : 26, 0] }} transition={{ duration: 7 + i * 1.4, repeat: Infinity, ease: 'easeInOut' }} />
      ))}
      {/* reflection of the hull */}
      <ellipse cx="590" cy="440" rx="270" ry="14" fill="#FF5B1A" opacity={lit ? 0.22 : 0.08} style={{ transition: 'opacity .8s' }} />
      {/* ship */}
      <motion.g style={{ x: shipX, y: shipY }}>
        <motion.g animate={bob} transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }} style={{ transformOrigin: '590px 420px' }}>
          {/* containers on deck */}
          {CONTAINERS.map(([x, c], i) => (<g key={x}><rect x={x} y="306" width="36" height="22" rx="1.5" fill={c} opacity={0.92 - (i % 3) * 0.08} /><rect x={x} y="328" width="36" height="22" rx="1.5" fill={CONTAINERS[(i + 3) % 7][1]} opacity=".8" /><path d={`M${x + 6} 306V328M${x + 12} 306V328M${x + 18} 306V328M${x + 24} 306V328M${x + 30} 306V328`} stroke="#0a0816" strokeOpacity=".28" /></g>))}
          {/* hull */}
          <path d="M296 350H884L846 428Q838 440 816 440H372Q350 440 342 428Z" fill="url(#hull)" stroke="#ECE9E2" strokeOpacity=".35" />
          <path d="M306 366H874L866 384H314Z" fill="#FF5B1A" opacity=".92" />
          <path d="M318 390H862" stroke="#ECE9E2" strokeOpacity=".25" />
          {Array.from({ length: 14 }).map((_, i) => <circle key={i} cx={352 + i * 34} cy="414" r="3" fill="#FFB27F" opacity=".95" />)}
          {/* deckhouse, funnel, mast */}
          <rect x="702" y="270" width="118" height="80" rx="3" fill="url(#deckhouse)" />
          <rect x="716" y="252" width="90" height="22" rx="2" fill="#E4DFFF" />
          <rect x="722" y="259" width="78" height="9" rx="1.5" fill="#17141F" />
          {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={726 + i * 15} y="260" width="10" height="7" fill="#FFB27F" opacity=".95" />)}
          {[0, 1, 2, 3].map((i) => <rect key={i} x={714 + i * 26} y="290" width="14" height="10" rx="1.5" fill="#17141F" opacity=".78" />)}
          <rect x="652" y="268" width="38" height="82" rx="3" fill="#0e0b18" stroke="#ECE9E2" strokeOpacity=".3" />
          <rect x="652" y="286" width="38" height="12" fill="#B8863B" opacity=".9" />
          <path d="M761 252V214M761 224L784 232M761 224L738 232" stroke="#ECE9E2" strokeOpacity=".65" strokeWidth="1.5" />
          <circle cx="761" cy="212" r="3" fill="#FF5B1A" />
          {/* bow, anchor and chain */}
          <path d="M312 372Q298 392 306 404" stroke="#ECE9E2" strokeOpacity=".4" fill="none" />
          <g transform="translate(318 396)" stroke="#ECE9E2" strokeOpacity=".7" fill="none" strokeWidth="1.6"><circle cy="-6" r="3" /><path d="M0-3V10M-6 4C-5 11 5 11 6 4M-4 0H4" /></g>
          {/* lamp glows */}
          <circle cx="761" cy="263" r="30" fill="url(#lamp)" opacity=".4" />
        </motion.g>
      </motion.g>
      </g>
      {/* mooring lines from the die pins down to the deck */}
      <g stroke="#CFC5FF" strokeOpacity=".7" strokeWidth="1.3" fill="none">
        {[0, 1, 2, 3, 4, 5].map((i) => <motion.path key={i} d={`M${520 + i * 28} ${606 + (i % 2) * 4}C${520 + i * 28} 618 ${400 + i * 46} 622 ${360 + i * 56} 640`} {...draw(i)} />)}
      </g>
      {/* die in three-quarter view, floating */}
      <motion.g style={{ x: dieX, y: dieY, opacity: crop ? 1 : 0.55 }}>
        <motion.g animate={reduce ? undefined : { y: [0, -7, 0] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}>
          <g transform="translate(442 416)">
            <polygon points="0,110 150,170 330,100 180,40" fill="#120f22" stroke="#8B73FF" strokeOpacity=".75" />
            <polygon points="0,110 150,170 150,196 0,136" fill="#171231" stroke="#8B73FF" strokeOpacity=".55" />
            <polygon points="150,170 330,100 330,126 150,196" fill="#0f0c1d" stroke="#8B73FF" strokeOpacity=".55" />
            <polygon points="14,110 152,163 316,100 178,48" fill="url(#dieTop)" />
            <g transform="matrix(164 -62 138 53 14 110)">
              {Array.from({ length: 6 }).map((_, r) => Array.from({ length: 9 }).map((__, c) => {
                if (r === 3 && c === 4) return null;
                const k = r * 9 + c;
                return <rect key={k} x={(c + 0.14) / 9} y={(r + 0.14) / 6} width={0.72 / 9} height={0.72 / 6} rx="0.012" fill={k % 7 === 0 ? '#B7A6FF' : '#5a4cc0'} opacity={k % 5 === 0 ? 0.95 : 0.6} />;
              }))}
            </g>
            <g transform="translate(160 104)">
              <circle r="46" fill="url(#latchGlow)" opacity={lit ? 1 : 0} style={{ transition: 'opacity .6s' }} />
              <polygon points="-24,0 0,-12 24,0 0,12" fill={lit ? '#FF5B1A' : '#6B4CF6'} stroke="#fff" strokeOpacity=".8" style={{ transition: 'fill .5s' }} />
              <text y="30" textAnchor="middle" fontFamily="Martian Mono Variable, monospace" fontSize="8" letterSpacing="1.2" fill="#ECE9E2">LATCH A</text>
            </g>
          </g>
        </motion.g>
      </motion.g>
      <text x="24" y="786" fontFamily="Martian Mono Variable, monospace" fontSize="9" letterSpacing="1.4" fill="#ECE9E2" fillOpacity=".5">25°07'N 56°21'E · ANCHORAGE</text>
    </svg>
  );
}

type PlateDef = { key: string; x: number; y: number; w: number; depth: number; tone: 'lamp' | 'flare'; node: React.ReactNode };

export function HeroArt({ lit, tick, children }: { lit: boolean; tick: number; children: React.ReactNode }) {
  const reduce = !!useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(1180);
  const px = useMotionValue(0), py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 70, damping: 18 }), sy = useSpring(py, { stiffness: 70, damping: 18 });
  useEffect(() => { const el = ref.current; if (!el) return; const m = () => setW(el.clientWidth); m(); const ro = new ResizeObserver(m); ro.observe(el); return () => ro.disconnect(); }, []);
  const wide = w >= 1100;
  const scale = Math.min(1, w / SW);
  const vessel = DEP?.vessels?.find((v: any) => v.key === 'tern1')?.name ?? 'MV Quiet Tern';
  const plates: PlateDef[] = [
    { key: 'berth', x: 0, y: 150, w: 228, depth: 8, tone: 'lamp', node: <BerthCard vessel={vessel} lit={lit} /> },
    { key: 'proof', x: 14, y: 340, w: 214, depth: 16, tone: 'flare', node: <ProofCard /> },
    { key: 'ledger', x: 952, y: 150, w: 228, depth: 10, tone: 'lamp', node: <Ledger /> },
    { key: 'flare', x: 944, y: 322, w: 236, depth: 18, tone: 'flare', node: <FlareReadout tick={tick} lit={lit} /> },
    { key: 'notice', x: 900, y: 500, w: 270, depth: 24, tone: 'lamp', node: <Notice vessel={vessel} /> },
  ];
  const list = (k: string) => plates.find((p) => p.key === k)!;
  return (
    <div ref={ref} className="relative mx-auto w-full max-w-[1180px]"
      onPointerMove={(e) => { if (reduce) return; const r = e.currentTarget.getBoundingClientRect(); px.set(((e.clientX - r.left) / r.width - 0.5) * 2); py.set(((e.clientY - r.top) / r.height - 0.5) * 2); }}
      onPointerLeave={() => { px.set(0); py.set(0); }}>
      {wide ? (
        <div className="relative" style={{ height: SH * scale }}>
          <div className="absolute left-0 top-0 origin-top-left" style={{ width: SW, height: SH, transform: `scale(${scale})` }}>
            <Scene lit={lit} sx={sx} sy={sy} reduce={reduce} crop={false} />
            {plates.map((p, i) => <Floating key={p.key} p={p} i={i} sx={sx} sy={sy} reduce={reduce} />)}
            <div className="absolute" style={{ left: 245, top: 30, width: 690 }}>{children}</div>
          </div>
        </div>
      ) : (
        <div>
          {children}
          <div className="relative mx-auto mt-6 aspect-[600/480] w-full max-w-[560px]"><Scene lit={lit} sx={sx} sy={sy} reduce={reduce} crop /></div>
          <div className="mx-auto mt-2 grid max-w-[640px] gap-3 px-1 sm:grid-cols-2">
            {['berth', 'flare', 'ledger', 'proof', 'notice'].map((k, i) => <Stack key={k} i={i} reduce={reduce}><Plate tone={list(k).tone}>{list(k).node}</Plate></Stack>)}
          </div>
        </div>
      )}
    </div>
  );
}
function Stack({ children, i, reduce }: { children: React.ReactNode; i: number; reduce: boolean }) {
  return <motion.div initial={reduce ? false : { opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: i * 0.06 }}>{children}</motion.div>;
}
function Floating({ p, i, sx, sy, reduce }: { p: PlateDef; i: number; sx: MotionValue<number>; sy: MotionValue<number>; reduce: boolean }) {
  const x = useTransform(sx, (v) => (reduce ? 0 : v * p.depth)); const y = useTransform(sy, (v) => (reduce ? 0 : v * p.depth * 0.6));
  return (
    <motion.div style={{ position: 'absolute', left: p.x, top: p.y, width: p.w, x, y }} initial={reduce ? false : { opacity: 0, y: 28, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 120, damping: 20, delay: 0.25 + i * 0.12 }}>
      <motion.div animate={reduce ? undefined : { y: [0, i % 2 ? -5 : 5, 0] }} transition={{ duration: 6 + i, repeat: Infinity, ease: 'easeInOut' }}><Plate tone={p.tone}>{p.node}</Plate></motion.div>
    </motion.div>
  );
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
      <div className="mt-1.5 flex justify-between"><span className="num whitespace-nowrap text-[12px]">4 / 4 months</span><span className="label whitespace-nowrap text-[9.5px]!" style={{ color: lit ? '#a83a00' : '#0E7C66' }}>{lit ? 'Released' : 'Held'}</span></div>
    </div>
  );
}
function Ledger() {
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S']; const missing = 4;
  return (
    <div className="p-3.5">
      <div className="label text-[9.5px]! text-brass mb-2">Wage ledger · last 7 days</div>
      <div className="grid grid-cols-7 gap-1">{days.map((d, i) => <div key={i} className="text-center"><div className={`mx-auto grid h-7 w-7 place-items-center rounded-md border ${i === missing ? 'border-mayday/60 text-mayday' : 'border-signal/50 text-signal'}`} aria-label={i === missing ? `${d}: missed` : `${d}: paid`}>{i === missing ? '×' : '✓'}</div><div className="label text-[9px]! text-ink/55 mt-0.5">{d}</div></div>)}</div>
      <Row k="Daily pay" v="0.002 USD₮0" />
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
