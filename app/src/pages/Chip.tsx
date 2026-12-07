import { useEffect, useMemo, useRef, useState } from 'react';
import { Page, H1, Lede, Plate, Pill, Section } from '../components/ui';
import { ChipDie, ChipLab } from '../components/Chip';
import { G, F, nf, DEP } from '../lib/data';
import { run, flareInput, TH, FLARE_OUT, guarantees } from '../lib/chip';
import { tr } from '../i18n';
import { useReducedMotion } from 'motion/react';

export default function Chip() {
  const [code, setCode] = useState(0);
  const [day, setDay] = useState(0);
  const [playing, setPlaying] = useState(false);
  const reduce = useReducedMotion();
  const timer = useRef<number | null>(null);
  const th = TH[code];
  // replay an unpaid voyage: one tick per frame
  const frames = useMemo(() => { const out: { state: number; input: number; out: number }[] = []; let st = 0; for (let d = 1; d <= th; d++) { const input = flareInput({ tick: true, aboard: true, code }); const r = run(st, input); out.push({ state: st, input, out: r.out }); st = r.state; } return out; }, [code, th]);
  useEffect(() => { if (!playing) return; timer.current = window.setInterval(() => setDay((d) => { if (d >= th) { setPlaying(false); return d; } return d + 1; }), reduce ? 60 : 260); return () => { if (timer.current) window.clearInterval(timer.current); }; }, [playing, th, reduce]);
  const f = frames[Math.max(0, Math.min(day, th) - 1)] ?? { state: 0, input: flareInput({ tick: false, aboard: true, code }), out: 0 };
  const lampOn = (n: string) => ((f.out >> FLARE_OUT.indexOf(n as never)) & 1) === 1;
  const pt = G.proofTransitions, pg = G.proofGangway;
  const g = useMemo(() => guarantees(), []);
  const dl = (name: string, hex: string) => { const url = URL.createObjectURL(new Blob([hex + '\n'], { type: 'text/plain' })); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url); };
  return (
    <Page wide>
      <div className="section-mark mb-2">The chip</div>
      <H1>Flare, gate by gate</H1>
      <Lede>One sequential chip decides the money. {F.chips.flare.nand} NAND gates and {F.chips.flare.latch} latches: a six-bit day counter, one latch that nobody can unlight, and a threshold chosen by three input pins.</Lede>
      <Plate><div className="grid gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="rounded-2xl bg-[#1d1928] p-2"><ChipDie state={f.state} input={f.input} /><p className="px-2 pb-1 pt-2 text-[12.5px] text-paper/80">{tr('Brass-ringed cells are the six counter latches. The large cell is latch A: once it lights, it stays lit.')}</p></div>
        <div className="grid content-start gap-4">
          <div className="label text-brass">{tr("Replay an unpaid voyage")}</div>
          <label className="grid gap-1.5"><span className="label">Threshold</span><select aria-label="Replay threshold" className="inp" value={code} onChange={(e) => { setCode(+e.target.value); setDay(0); setPlaying(false); }}>{TH.map((t, i) => <option key={i} value={i}>{t} unpaid days</option>)}</select></label>
          <label className="grid gap-1.5"><span className="label flex justify-between"><span>{tr("Ship day")}</span><span className="num text-[13px]">{day} of {th}</span></span><input aria-label="Ship day" type="range" min={0} max={th} value={day} onChange={(e) => { setPlaying(false); setDay(+e.target.value); }} className="h-11 w-full accent-[#6B4CF6]" /></label>
          <div className="flex gap-2"><button className="btn btn-flare btn-sm" onClick={() => { if (day >= th) setDay(0); setPlaying((p) => !p); }}>{playing ? 'Pause' : day >= th ? 'Replay' : 'Play'}</button><button className="btn btn-ghost btn-sm" onClick={() => { setPlaying(false); setDay(0); }}>{tr("Reset")}</button></div>
          <div className="grid grid-cols-3 gap-2">{FLARE_OUT.map((n) => <div key={n} className={`rounded-xl border px-2 py-2 text-center ${lampOn(n) ? (n === 'RELEASE' || n === 'ABANDONED' ? 'border-flare bg-flare/15' : 'border-lamp bg-lamp/10') : 'border-ink/12'}`}><div className="label text-[9px]! tracking-[.06em]!">{n.replace('_', ' ')}</div><div className="num text-[12px]">{lampOn(n) ? 'on' : 'off'}</div></div>)}</div>
          <p className="text-[13px] text-ink/70">Counter {f.state & 63}. The latch is {((f.state >> 6) & 1) || day >= th ? 'set' : 'clear'}. After it is set, no input pattern clears it: the exhaustive table below covers all 32,768 state and input pairs.</p>
        </div>
      </div></Plate>
      <div className="h-12" /><Section n="02" title="What the chip guarantees, checked on mainnet" />
      <Plate><div className="grid gap-4 p-5 sm:p-6 md:grid-cols-2">
        {[
          ['No pattern clears the latch', `Once latch A is lit, no state and input pair clears it: ${nf(g.cleared)} of ${nf(g.pairs)} pairs do.`],
          ['RELEASE fires only on the beat the latch turns on', `Of every pair where RELEASE is high, ${nf(g.relBad)} are not the beat the latch turns on.`],
          ['No early light without a crew report', `With no crew report and no repatriation input, the latch lit before the chosen threshold in ${nf(g.early)} of ${nf(g.lit)} lighting pairs.`],
          ['No threshold above 60 days', `The largest of the eight threshold codes is ${g.maxDays} days. A looser rule cannot be wired.`],
        ].map(([t, d]) => (<div key={t} className="rounded-xl border border-ink/12 bg-paper/60 p-4"><h3 className="text-[20px]">{tr(t)}</h3><p className="mt-1 text-[14px] leading-[22px] text-ink/75 num">{d}</p></div>))}
        <p className="num text-[13px] text-ink/70 md:col-span-2">Checked on {nf(pt.pairs)} of {nf(2 ** 15)} pairs{pt.network === 'mainnet' ? ` at block ${pt.blocks?.[0] ?? pt.block}` : ' on a fork'}: {nf(pt.matched)} matched step() on X Layer, so the model that these lines read is the chip on chain.</p>
      </div></Plate>
      <div className="h-12" /><Section n="03" title="Chip lab" />
      <Plate><div className="p-4 sm:p-6"><ChipLab /></div></Plate>
      <div className="h-12" /><Section n="04" title="Exhaustive proof" />
      <Plate><div className="scroll-x p-3 sm:p-5"><table className="t"><thead><tr><th>{tr("Check")}</th><th>{tr("Pairs")}</th><th>{tr("Matched")}</th><th>{tr("Where")}</th><th>Status</th></tr></thead><tbody>
        <tr><td>{tr("Flare: every state and input against step()")}</td><td className="num">{nf(pt.pairs)}</td><td className="num">{nf(pt.matched)}</td><td>{pt.network === 'mainnet' ? `X Layer block ${pt.blocks?.[0] ?? ''}` : `mainnet fork, block ${pt.blocks?.[0] ?? ''}`}</td><td><Pill v={pt.network === 'mainnet' ? 'observed' : 'review'} /></td></tr>
        <tr><td>{tr("Gangway: every input against step()")}</td><td className="num">{nf(pg.inputs)}</td><td className="num">{nf(pg.matched)}</td><td>{pg.network === 'mainnet' ? `X Layer block ${pg.block}` : `mainnet fork, block ${pg.block}`}</td><td><Pill v={pg.network === 'mainnet' ? 'observed' : 'review'} /></td></tr>
        <tr><td>{tr("Flare against an independent reference (Python)")}</td><td className="num">{nf(F.proof.referenceCrosscheck.flare.compared)}</td><td className="num">{nf(F.proof.referenceCrosscheck.flare.compared - F.proof.referenceCrosscheck.flare.mismatches)}</td><td>local, tests/chips.test.ts</td><td><Pill v="observed" /></td></tr>
      </tbody></table><p className="px-3 pt-3 text-[12.5px] text-ink/65">Netlist hash {String(pt.netlistHash).slice(0, 18)}… re-read at the end of each run. A fork row turns into a mainnet row when the proof is re-run against X Layer.</p></div></Plate>
      <div className="h-12" /><Section n="05" title="Netlists and size" />
      <div className="grid gap-5 md:grid-cols-3">
        {[['Flare', F.chips.flare, G.netlists.flare, 'flare'], ['Gangway', F.chips.gangway, G.netlists.gangway, 'gangway']].map(([t, c, n, k]: any) => (
          <Plate key={t}><div className="grid gap-2 p-5"><h3 className="text-[24px]">{t}</h3><div className="num text-[14px]">{c.nand} NAND · {c.latch} LATCH · {c.ref} REF</div><div className="num mono-wrap text-[11.5px] text-ink/65">{n.hash}</div>{DEP?.circuits?.[k] && <div className="num text-[13px]">Circuit #{DEP.circuits[k].id} on processor #212</div>}<button className="btn btn-ghost btn-sm w-fit" onClick={() => dl(`${k}.netlist.hex`, n.hex)}>{tr("Download netlist")}</button></div></Plate>))}
        <Plate><div className="grid gap-2 p-5"><h3 className="text-[24px]">{tr("REF target")}</h3><p className="text-[14px] leading-[22px] text-ink/75">The day counter increments with local gates. A REF to a shared adder circuit is allowed by the format and was left out on purpose: it adds a second circuit to trust for no gain in this size.</p></div></Plate>
      </div>
    </Page>
  );
}
