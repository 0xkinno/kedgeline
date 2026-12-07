import { tr, trf, useLang } from '../i18n';
import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { HeroArt, HeroBackdrop } from '../components/Hero';
import { ChipDie, ChipLab } from '../components/Chip';
import { Plate, Pill, TxLink, Section } from '../components/ui';
import { F, G, DEP, nf, stamp, NETWORK_LABEL } from '../lib/data';
import { run, stateAfterUnpaid, flareInput } from '../lib/chip';
import { useRoute, go } from '../lib/route';

const S = (id: string) => G.sources.facts.find((f: any) => f.id === id);
const mainnet = DEP?.network === 'mainnet';

export default function Landing() {
  const { q } = useRoute();
  useEffect(() => { const s = q.get('s'); if (s) setTimeout(() => document.getElementById(s)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); }, [q]);
  return (
    <div id="main" tabIndex={-1}>
      <Hero />
      <Story />
      <Rules />
      <ChipSection />
      <ProofSection />
      <Who />
      <Cta />
    </div>
  );
}

function useLatch() {
  const reduce = useReducedMotion();
  const [tick, setTick] = useState(reduce ? 60 : 56);
  useEffect(() => {
    if (reduce) { setTick(60); return; }
    let t = 56; const id = window.setInterval(() => { t += 1; setTick(t); if (t >= 60) window.clearInterval(id); }, 900);
    return () => window.clearInterval(id);
  }, [reduce]);
  return { tick, lit: tick >= 60 };
}

const HEADS = 'Four months of wages, on board before he signs on.';

function Hero() {
  useLang();
  const HEAD = tr(HEADS).split(' ').length > 1 ? tr(HEADS).split(' ') : tr(HEADS).split('');
  const sim = F.simulation;
  const reduce = useReducedMotion();
  const { tick, lit } = useLatch();
  return (
    <section aria-labelledby="h" className="relative overflow-hidden">
      <HeroBackdrop lit={lit} />
      <div className="relative mx-auto max-w-[1180px] px-5 pb-10 pt-24">
        <HeroArt lit={lit} tick={tick}>
        <div className="mx-auto max-w-[690px] text-center text-paper">
          <motion.div initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="label mb-5 inline-flex items-center gap-2 rounded-full border border-paper/20 bg-paper/5 px-3.5 py-1.5 text-[#CFC5FF] backdrop-blur"><span className="h-1.5 w-1.5 rounded-full bg-flare" />X Layer · TapeOut</motion.div>
          <h1 id="h" className="text-balance text-[40px] leading-[1.05] sm:text-[54px] lg:text-[58px]">
            {HEAD.map((w, i) => (
              <span key={i} className="inline-block overflow-hidden pb-[0.12em] align-bottom"><motion.span className="inline-block" initial={reduce ? false : { y: '105%' }} animate={{ y: 0 }} transition={{ duration: 0.8, delay: 0.1 + i * 0.07, ease: [0.22, 1, 0.36, 1] }}>{w}{i < HEAD.length - 1 && HEAD.length < 20 ? '\u00a0' : ''}</motion.span></span>
            ))}
          </h1>
          <motion.p initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.7 }} className="mx-auto mt-6 max-w-[58ch] text-[18px] leading-[28px] text-paper/80">{tr("A shipowner locks four months of each berth's wages and the fare home before anyone signs on. The Flare chip on X Layer releases them the day the ship is abandoned: it lights a latch nobody can unlight, and the reserve moves to the crew.")}</motion.p>
          <motion.div initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.85 }} className="mt-8 flex flex-wrap justify-center gap-3">
            <a className="btn btn-flare" href="#/voyage">{tr('Watch a voyage')}</a>
            <a className="btn btn-lamp on-dark" href="#/chip">{tr('Read the chip')}</a>
          </motion.div>
          <motion.ul initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 1.1 }} className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-1 text-[12px] text-paper/85">
            <li className="num whitespace-nowrap"><b>{nf(F.proof.transitions.matched)} / {nf(F.proof.transitions.total)}</b> transitions match X Layer</li>            <li className="num whitespace-nowrap"><b>{nf(F.cases.replayed)}</b> real cases replayed</li>            <li className="num whitespace-nowrap"><b>{mainnet ? 'Live on mainnet' : 'Mainnet fork rehearsal'}</b></li>
          </motion.ul>
          <p className="mt-3 text-[12.5px] text-paper/80">{trf('Every seafarer who signs on leaves owning a TapeOut chip: {0} outside the team so far.', F.community?.outsideTeam ?? 0)}</p>
          <p className="sr-only">Simulation: {sim.voyages} voyages, {sim.falseLights} false lights, {sim.missedLights} missed lights.</p>
        </div>
        </HeroArt>
      </div>
    </section>
  );
}

function Fade({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return <motion.div className={className} initial={reduce ? false : { opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.5 }}>{children}</motion.div>;
}

function Story() {
  const rows = ['itf_2025_seafarers_abandoned', 'itf_2025_ships', 'itf_2025_owed_usd', 'itf_2025_recovered_usd', 'insurer_eight_months', 'imo_longest_case_months', 'mlc_abandonment_trigger_months', 'mlc_security_wage_months'];
  const label: Record<string, string> = { itf_2025_seafarers_abandoned: 'Seafarers abandoned in 2025', itf_2025_ships: 'Ships involved in 2025', itf_2025_owed_usd: 'Wages owed in 2025 (USD)', itf_2025_recovered_usd: 'Recovered and returned by the ITF (USD)', insurer_eight_months: 'Months one insurer took to accept liability', imo_longest_case_months: 'Months the longest cases lasted', mlc_abandonment_trigger_months: 'Months of unpaid wages that count as abandonment (MLC)', mlc_security_wage_months: 'Months of wages the financial security must cover (MLC)' };
  return (
    <section id="story" className="mx-auto max-w-[1180px] px-5 py-20">
      <Fade>
        <Section n="01" title="Day 63 at anchor" />
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <div className="max-w-[56ch] space-y-4 text-[17px] leading-[28px]">
            <h2 className="mb-5 text-[36px] sm:text-[44px]">{tr('The ship is still there. The pay is not.')}</h2>
            <p>{tr('A wiper signs on for a contract that says wages arrive monthly. In the second month they stop. The ship sits at anchor, the owner stops answering, and the crew buys food from what is left.')}</p>
            <p>{tr('The Maritime Labour Convention already says what happens next: after two months without pay the crew count as abandoned, and a financial security must cover up to four months of wages and the trip home.')}</p>
            <p>{tr('The rule exists. The wait is the problem. One insurer in an ITF paper took eight months to accept liability. Kedgeline moves the money before that argument starts: the reserve is locked first, and a chip decides.')}</p>
          </div>
          <Plate><div className="scroll-x p-2 sm:p-4">
            <table className="t"><thead><tr><th>{tr('Fact')}</th><th className="text-right">{tr('Value')}</th><th>{tr('Source')}</th></tr></thead><tbody>
              {rows.map((id) => { const f = S(id); const big = f.value >= 100000; return (<tr key={id}><td>{label[id]}</td><td className="num text-right whitespace-nowrap">{big ? nf(f.value) : f.value}</td><td><a className="link-lamp text-[13px]" href={f.source} target="_blank" rel="noreferrer noopener">source</a></td></tr>); })}
            </tbody></table>
            <p className="px-3 pb-2 pt-3 text-[12px] text-ink/65">Each quote is asserted by a test against the source page. Retrieved {G.sources.retrieved}.</p>
          </div></Plate>
        </div>
      </Fade>
    </section>
  );
}

function Rules() {
  const rules = [
    { n: 'Rule 1', t: 'No reserve, no sign-on', d: 'The Gangway chip checks six conditions before a sailor can sign on. If the four months and the fare are not locked, it refuses with a code you can read.', scene: <Gangway /> },
    { n: 'Rule 2', t: 'Wages arrive daily', d: 'Each ship day the chest pays a berth its day wage from the running fund, straight to an account the sailor owns. A missed day is recorded, not hidden.', scene: <Ledger /> },
    { n: 'Rule 3', t: 'The latch lights once', d: 'The Flare chip counts unpaid days. At the threshold it lights a latch and the whole reserve is released. Paying late afterwards changes nothing.', scene: <Lamp /> },
  ];
  return (
    <section id="how" className="mx-auto max-w-[1180px] px-5 pb-20">
      <Section n="02" title="Three rules" />
      <div className="grid gap-5 md:grid-cols-3">
        {rules.map((r, i) => (
          <Fade key={r.n}><Plate tone={i === 2 ? 'flare' : 'lamp'} className="h-full"><div className="p-5">
            <div className="mb-4 grid h-[150px] place-items-center rounded-xl bg-[#1d1928]">{r.scene}</div>
            <div className="label text-brass">{tr(r.n)}</div><h3 className="mt-1 text-[26px]">{tr(r.t)}</h3><p className="mt-2 text-[15px] leading-[24px] text-ink/80">{tr(r.d)}</p>
          </div></Plate></Fade>
        ))}
      </div>
    </section>
  );
}
const Gangway = () => (<svg viewBox="0 0 220 120" width="200" height="110" aria-hidden="true"><path d="M20 90H200" stroke="#ECE9E2" strokeOpacity=".4" /><path d="M40 90L100 40H150L180 90" fill="none" stroke="#CFC5FF" strokeWidth="2" /><g stroke="#FF5B1A" strokeWidth="3" fill="none"><circle cx="110" cy="62" r="7" /><circle cx="124" cy="62" r="7" /><circle cx="138" cy="62" r="7" /></g><rect x="96" y="70" width="52" height="10" rx="3" fill="#6B4CF6" /></svg>);
const Ledger = () => (<svg viewBox="0 0 220 120" width="200" height="110" aria-hidden="true"><rect x="70" y="20" width="80" height="80" rx="40" fill="#241f3e" stroke="#ECE9E2" strokeOpacity=".5" strokeWidth="3" /><rect x="82" y="32" width="56" height="56" rx="28" fill="#0f0c1d" stroke="#9A7A3E" strokeWidth="2" />{[0, 1, 2].map((i) => <circle key={i} cx={110} cy={10 + i * 18} r="6" fill="#FFB27F" opacity={0.9 - i * 0.2}><animate attributeName="cy" values={`${-10 + i * 18};${60 + i * 6}`} dur="2.2s" begin={`${i * 0.7}s`} repeatCount="indefinite" /></circle>)}</svg>);
const Lamp = () => (<svg viewBox="0 0 220 120" width="200" height="110" aria-hidden="true"><defs><radialGradient id="rg"><stop offset="0" stopColor="#FF5B1A" /><stop offset="1" stopColor="#FF5B1A" stopOpacity="0" /></radialGradient></defs><circle cx="110" cy="42" r="46" fill="url(#rg)" opacity=".7" /><rect x="76" y="70" width="68" height="34" rx="6" fill="#6B4CF6" /><rect x="102" y="80" width="16" height="14" rx="3" fill="#FF5B1A" /><path d="M110 70V24" stroke="#FF8A4D" strokeWidth="3" strokeLinecap="round" /></svg>);

function ChipSection() {
  const st = stateAfterUnpaid(59, 0), inp = flareInput({ tick: true, aboard: true, code: 0 });
  void run;
  return (
    <section id="chip" className="mx-auto max-w-[1180px] px-5 pb-20">
      <Section n="03" title="The chip" />
      <h2 className="mb-3 text-[36px] sm:text-[44px]">Flare: {F.chips.flare.nand} NAND gates and {F.chips.flare.latch} latches</h2>
      <p className="mb-8 max-w-[62ch] text-[17px] leading-[28px] text-ink/80">{tr('Every cell below is a gate of the Flare chip taped out on X Layer. Move the controls and the cells change. Then ask X Layer to run the same beat and compare.')}</p>
      <Plate><div className="p-4 sm:p-6"><ChipLab /></div></Plate>
      <div className="mt-6 grid gap-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:items-center">
        <div className="rounded-2xl bg-[#1d1928] p-2"><ChipDie state={st} input={inp} compact /></div>
        <p className="text-[15px] leading-[24px] text-ink/80">Day 60 is not a wire. It is a counter, and the counter feeds a latch. Once the latch is set, no input can clear it: that is why a late payment cannot take the reserve back. <a className="link-lamp" href="#/chip">{tr('Open the full chip page')}</a>.</p>
      </div>
    </section>
  );
}

function ProofSection() {
  const v = G.voyage; const steps = (v?.steps ?? []).filter((s: any) => s.tx);
  const tn = F.proof.transitions;
  const kinds: Record<string, string> = { 'reserve-locked': 'Reserve locked', 'signed-on': 'Sign-on', 'running-funded': 'Running fund', 'day-paid': 'Day paid', 'day-unpaid': 'Day missed', warned: 'Warning', lit: 'Flare lit', released: 'Reserve released' };
  return (
    <section id="proof" className="bg-ink py-20 text-paper">
      <div className="mx-auto max-w-[1180px] px-5">
        <div className="section-mark mb-2 text-[#d4b46f]!">04 · {tr('Proof')}</div>
        <h2 className="mb-8 text-[36px] sm:text-[44px]">{tr('Numbers a script wrote')}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat big={`${nf(tn.matched)} / ${nf(tn.total)}`} small="chip transitions match step() on X Layer" />
          <Stat big={nf(F.cases.replayed)} small={`real ITF cases replayed, retrieved ${F.cases.retrieved}`} />
          <Stat big={`${F.simulation.falseLights} / ${F.simulation.missedLights}`} small={`false and missed lights in ${nf(F.simulation.voyages)} simulated voyages`} />
          <Stat big={`${F.cases.coveredShare}%`} small="of crew-months owed in those cases fit inside four months of cover" />
        </div>
        <div className="mt-10">
          <div className="mb-3 flex flex-wrap items-center gap-3"><h3 className="text-[26px]">Recorded voyage: {v?.vessel ?? 'MV Quiet Tern'}</h3><Pill v={v?.network === 'mainnet' ? 'observed' : 'review'}>{v?.network === 'mainnet' ? 'recorded on X Layer mainnet' : 'recorded on a mainnet fork'}</Pill></div>
          <div className="scroll-x rounded-2xl border border-paper/15 bg-[#1d1928] p-2">
            <table className="t tdark text-paper!"><thead><tr><th>{tr('Step')}</th><th>{tr('Day')}</th><th>{tr('Transaction')}</th></tr></thead><tbody>
              {steps.map((s: any, i: number) => (<tr key={i}><td>{tr(kinds[s.kind] ?? s.kind)}</td><td className="num">{s.day ?? ''}</td><td>{v.network === 'mainnet' ? <span className="[&_a]:text-[#CFC5FF]!"><TxLink hash={s.tx} /></span> : <span className="num text-[13px] text-paper/70">{s.tx.slice(0, 10)}…{s.tx.slice(-6)} (fork)</span>}</td></tr>))}
            </tbody></table>
          </div>
          <a className="btn btn-flare mt-6" href="#/proof">{tr('Check it yourself')}</a>
        </div>
      </div>
    </section>
  );
}
const Stat = ({ big, small }: { big: string; small: string }) => (<div className="rounded-2xl border border-paper/15 bg-[#1d1928] p-5"><div className="num text-[30px] font-semibold leading-tight break-words">{big}</div><p className="mt-2 text-[14px] leading-[22px] text-paper/75">{small}</p></div>);

function Who() {
  const cols = [
    { t: 'Seafarer', d: 'Signs on only when the reserve is locked. Owns the crew account the wages land in. Can send a crew report, ask for repatriation and print a statement.' },
    { t: 'Shipowner or manning agent', d: 'Locks four months of wages and the fare per berth once, funds the running days, and gets surplus back only while no one is abandoned.' },
    { t: 'Flag registry or union', d: 'Reads the same public record. One address shows every vessel, every day paid and every release, with no private ledger.' },
  ];
  const w = F.wages;
  return (
    <section id="who" className="mx-auto max-w-[1180px] px-5 py-20">
      <Section n="05" title="Who it is for and who pays" />
      <div className="grid gap-5 md:grid-cols-3">{cols.map((c) => (<Fade key={c.t}><Plate className="h-full"><div className="p-5"><h3 className="text-[26px]">{tr(c.t)}</h3><p className="mt-2 text-[15px] leading-[24px] text-ink/80">{tr(c.d)}</p></div></Plate></Fade>))}</div>
      <Plate className="mt-6"><div className="scroll-x p-3 sm:p-5">
        <table className="t"><thead><tr><th>{tr('Who')}</th><th>{tr('Pays')}</th><th>{tr('For')}</th></tr></thead><tbody>
          <tr><td>Shipowner</td><td className="num">{(w.protocolFeeBps / 100).toFixed(2)}% of the reserve locked</td><td>Locking the reserve and running the chip</td></tr>
          <tr><td>{tr('Seafarer')}</td><td className="num">0</td><td>Everything, including the notices</td></tr>
          <tr><td>Reserve per berth</td><td className="num">{w.reservePerBerthUsdt0} USD₮0 at demo scale</td><td>Four months at {w.monthlyUsdt0} per month plus a fare of {w.fareUsdt0}</td></tr>
        </tbody></table>
      </div></Plate>
      <p className="mt-3 text-[13px] text-ink/65">{tr('Demo scale keeps the test funds small. The chip and the rules do not change with the amounts.')}</p>
    </section>
  );
}

function Cta() {
  return (
    <section className="bg-[#17141F] py-16 text-paper">
      <div className="mx-auto flex max-w-[1180px] flex-col items-start justify-between gap-6 px-5 md:flex-row md:items-center">
        <div><h2 className="text-[34px] sm:text-[44px]">{tr('Run a voyage')}</h2><p className="mt-2 max-w-[50ch] text-paper/75">Replay the recorded voyage, or sign on with your own wallet and watch the latch light. Network: {NETWORK_LABEL}. Last read {stamp(G.voyage?.recordedAt)}.</p></div>
        <button className="btn btn-flare" onClick={() => go('/voyage')}>{tr('Open the voyage')}</button>
      </div>
    </section>
  );
}
