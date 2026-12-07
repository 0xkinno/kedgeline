import { useMemo, useState } from 'react';
import { signals, flare, run, stateAfterUnpaid, askChain, TH, FLARE_OUT, flareInput, toBits } from '../lib/chip';
import { Pill } from './ui';

const COLS = 21;
/** Die view: every gate drawn as a cell, lit by the signal it carries in the current beat. */
export function ChipDie({ state, input, compact = false }: { state: number; input: number; compact?: boolean }) {
  const { s, base } = useMemo(() => signals(flare, toBits(state, 7), toBits(input, 8)), [state, input]);
  const recs = flare.recs;
  const rows = Math.ceil(recs.length / COLS);
  const cell = 14, gap = 3, pad = 30;
  const W = pad * 2 + COLS * (cell + gap), H = pad * 2 + rows * (cell + gap);
  const latchIdx = recs.map((r, i) => (r.op === 1 ? i : -1)).filter((i) => i >= 0);
  const aIdx = latchIdx[latchIdx.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Flare chip die, ${recs.length} cells, latch A is ${s[base + aIdx] ? 'lit' : 'dark'}`} className="block h-auto w-full max-w-full">
      <rect x="6" y="6" width={W - 12} height={H - 12} rx="14" fill="#1d1928" stroke="#6B4CF6" strokeOpacity=".6" />
      {!compact && <title>Brass-ringed cells are the six counter latches; the large cell is latch A</title>}
      {Array.from({ length: 14 }).map((_, i) => <g key={i} stroke="#6B4CF6" strokeOpacity=".5" strokeWidth="2"><line x1={pad + i * ((W - pad * 2) / 13)} y1="0" x2={pad + i * ((W - pad * 2) / 13)} y2="6" /><line x1={pad + i * ((W - pad * 2) / 13)} y1={H - 6} x2={pad + i * ((W - pad * 2) / 13)} y2={H} /></g>)}
      {recs.map((r, i) => {
        const x = pad + (i % COLS) * (cell + gap), y = pad + Math.floor(i / COLS) * (cell + gap);
        const v = s[base + i];
        if (i === aIdx) return null;
        const isLatch = r.op === 1;
        const fill = isLatch ? (v ? '#FF5B1A' : '#3b2f7a') : v ? '#8B73FF' : '#2a2438';
        return <rect key={i} x={x} y={y} width={cell} height={cell} rx="3" fill={fill} stroke={isLatch ? '#D4B46F' : 'none'} strokeWidth={isLatch ? 2 : 0} style={{ transition: 'fill .25s' }} />;
      })}
      {(() => {
        const i = aIdx; const x = pad + (i % COLS) * (cell + gap), y = pad + Math.floor(i / COLS) * (cell + gap); const lit = s[base + i] === 1;
        return (<g>
          <rect x={x - 6} y={y - 6} width={cell + 12} height={cell + 12} rx="5" fill={lit ? '#FF5B1A' : '#3b2f7a'} stroke="#fff" strokeOpacity=".6" style={{ filter: lit ? 'drop-shadow(0 0 10px rgba(255,91,26,.9))' : 'none', transition: 'fill .3s' }} />
          {!compact && <text x={x + cell / 2} y={y - 12} textAnchor="middle" fontFamily="Martian Mono Variable, monospace" fontSize="9" letterSpacing="1" fill="#ECE9E2">LATCH A</text>}
        </g>);
      })()}
    </svg>
  );
}

export function ChipLab() {
  const [days, setDays] = useState(57);
  const [code, setCode] = useState(0);
  const [paid, setPaid] = useState(false);
  const [aboard, setAboard] = useState(true);
  const [testimony, setTestimony] = useState(false);
  const [repat, setRepat] = useState(false);
  const [chain, setChain] = useState<null | { match: boolean; text: string }>(null);
  const [busy, setBusy] = useState(false);

  const state = useMemo(() => stateAfterUnpaid(days, code), [days, code]);
  const input = flareInput({ tick: true, paid, aboard, testimony, repat, code });
  const local = useMemo(() => run(state, input), [state, input]);
  const lamps = FLARE_OUT.map((n, i) => ({ n, on: ((local.out >> i) & 1) === 1 }));
  const dieInput = input;
  const lit = ((local.state >> 6) & 1) === 1;

  async function ask() {
    setBusy(true); setChain(null);
    try { const r = await askChain(state, input); const match = r.state === local.state && r.out === local.out; setChain({ match, text: `X Layer step(): state 0x${r.state.toString(16).padStart(2, '0')}, outputs 0b${r.out.toString(2).padStart(6, '0')}. Local run: state 0x${local.state.toString(16).padStart(2, '0')}, outputs 0b${local.out.toString(2).padStart(6, '0')}.` }); }
    catch (e: any) { setChain({ match: false, text: String(e?.shortMessage ?? e?.message ?? e) }); }
    finally { setBusy(false); }
  }
  const T = (label: string, v: boolean, set: (b: boolean) => void) => (
    <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-ink/12 bg-paper/60 px-3 text-[14px]"><span>{label}</span>
      <input type="checkbox" className="h-5 w-5 accent-[#6B4CF6]" checked={v} onChange={(e) => { setChain(null); set(e.target.checked); }} /></label>
  );
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="grid content-start gap-3">
        <label className="grid gap-1.5"><span className="label flex justify-between"><span>Unpaid days so far</span><span className="num text-[13px]">{days} of {TH[code]}</span></span>
          <input aria-label="Unpaid days so far" type="range" min={0} max={TH[code]} value={Math.min(days, TH[code])} onChange={(e) => { setChain(null); setDays(+e.target.value); }} className="h-11 w-full accent-[#6B4CF6]" /></label>
        <label className="grid gap-1.5"><span className="label">Threshold</span>
          <select aria-label="Threshold" className="min-h-[44px] rounded-xl border border-ink/20 bg-sheet px-3 text-[15px]" value={code} onChange={(e) => { setChain(null); const c = +e.target.value; setCode(c); setDays((d) => Math.min(d, TH[c])); }}>
            {TH.map((t, i) => <option key={i} value={i}>{t} unpaid days (code {i})</option>)}</select></label>
        <div className="grid gap-2 sm:grid-cols-2">{T('Wage paid today', paid, setPaid)}{T('Crew aboard', aboard, setAboard)}{T('Crew report quorum', testimony, setTestimony)}{T('Repatriation overdue', repat, setRepat)}</div>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button className="btn btn-lamp btn-sm" onClick={ask} disabled={busy}>{busy ? 'Asking X Layer…' : 'Ask X Layer'}</button>
          {chain && <Pill v={chain.match ? 'observed' : 'refused'}>{chain.match ? 'match' : 'no match'}</Pill>}
        </div>
        {chain && <p className="num text-[12px] leading-[20px] text-ink/75 break-words" role="status">{chain.text}</p>}
      </div>
      <div>
        <div className="mb-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {lamps.map((l) => (
            <div key={l.n} className={`rounded-xl border px-2 py-2 text-center ${l.on ? (l.n === 'RELEASE' || l.n === 'ABANDONED' ? 'border-flare bg-flare/15' : 'border-lamp bg-lamp/10') : 'border-ink/12 bg-paper/50'}`}>
              <div aria-hidden className={`mx-auto mb-1.5 h-3 w-3 rounded-full ${l.on ? (l.n === 'RELEASE' || l.n === 'ABANDONED' ? 'bg-flare' : 'bg-lamp') : 'bg-ink/20'}`} />
              <div className="label text-[9px]! tracking-[.06em]! break-words">{l.n.replace('_', ' ')}</div><span className="sr-only">{l.on ? 'on' : 'off'}</span>
            </div>))}
        </div>
        <div className="rounded-2xl bg-[#1d1928] p-2"><ChipDie state={state} input={dieInput} /></div>
        <p className="mt-2 text-[13px] text-ink/70">{lit ? 'The latch is lit after this beat and stays lit.' : 'Latch A is dark after this beat.'} Counter {local.state & 63} of {TH[code]}.</p>
      </div>
    </div>
  );
}
