import { tr } from '../i18n';
import { useState } from 'react';
import { Page, H1, Lede, Plate, Pill, Section, TxLink, Notice, Pending, Meter, RelayChoice } from '../components/ui';
import { G, DEP, CHEST, usd, short, stamp, NETWORK_LABEL, explorer } from '../lib/data';
import { client, LOG_KIND, PER_BERTH_KINDS, loadBerth } from '../lib/chain';
import { useVessel, usePoll, vesselLog } from '../lib/hooks';
import { useWallet } from '../lib/wallet';
import { signOn, settle, reason } from '../lib/actions';

const KIND: Record<string, string> = { 'reserve-locked': 'Reserve locked', 'signed-on': 'Sign-on', 'running-funded': 'Running fund topped up', 'day-paid': 'Day paid', 'day-unpaid': 'Day missed', warned: 'Warning sent', lit: 'Flare lit', released: 'Reserve released' };

export default function Voyage() {
  const v = G.voyage;
  return (
    <Page>
      <div className="section-mark mb-2">Voyage</div>
      <H1>Watch the latch light</H1>
      <Lede>First a finished voyage, with every step tied to a transaction you can open. Then your own: sign on to a vessel with your wallet and watch the same chip decide.</Lede>
      <Recorded v={v} />
      <div className="h-12" />
      <Live />
    </Page>
  );
}

function Recorded({ v }: { v: any }) {
  const [verify, setVerify] = useState<Record<string, string>>({});
  if (!v) return <Notice>{tr("No recorded voyage is available yet.")}</Notice>;
  const mainnet = v.network === 'mainnet';
  const steps = v.steps as any[];
  async function check(tx: string) {
    setVerify((s) => ({ ...s, [tx]: 'checking' }));
    try { const rc = await client.getTransactionReceipt({ hash: tx as `0x${string}` }); setVerify((s) => ({ ...s, [tx]: `${rc.status} in block ${rc.blockNumber}` })); }
    catch { setVerify((s) => ({ ...s, [tx]: 'not found on X Layer' })); }
  }
  const lastUnpaid = steps.filter((s) => s.day != null);
  return (
    <section aria-labelledby="rec">
      <Section n="01" title="Recorded voyage" />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 id="rec" className="text-[30px]">{v.vessel}</h2>
        <Pill v={mainnet ? 'observed' : 'review'}>{mainnet ? `recorded on X Layer mainnet, ${stamp(v.recordedAt)}` : `recorded on a mainnet fork, ${stamp(v.recordedAt)}`}</Pill>
      </div>
      {!mainnet && <div className="mb-4"><Notice>{tr("This record was made on a local fork of X Layer to rehearse the deployment. The mainnet voyage replaces it once the contract is live.")}</Notice></div>}
      <Plate><ol className="divide-y divide-ink/10">
        {steps.map((s, i) => (
          <li key={i} className="grid gap-2 p-4 sm:grid-cols-[44px_1fr_auto] sm:items-center">
            <span className="num grid h-9 w-9 place-items-center rounded-full border border-ink/20 text-[13px]">{i + 1}</span>
            <div className="min-w-0">
              <div className="font-semibold">{KIND[s.kind] ?? s.kind}{s.day != null ? ` · ship day ${s.day}` : ''}{s.berth != null ? ` · berth ${s.berth + 1}` : ''}</div>
              {s.unpaidDays != null && <div className="text-[13px] text-ink/70 num">Unpaid days {s.unpaidDays}{s.abandoned ? ' · latch lit' : ''}</div>}
              <div className="mt-1">{mainnet ? <TxLink hash={s.tx} /> : <span className="num text-[12.5px] text-ink/60 mono-wrap">{s.tx}</span>}</div>
              {verify[s.tx] && <div role="status" className="num mt-1 text-[12px] text-signal">{verify[s.tx]}</div>}
            </div>
            <button className="btn btn-ghost btn-sm" disabled={!mainnet} title={mainnet ? 'Read this transaction from X Layer now' : 'Fork records cannot be re-read on mainnet'} onClick={() => check(s.tx)}>{tr("Re-verify")}</button>
          </li>))}
      </ol></Plate>
      <p className="mt-3 text-[13px] text-ink/65">{lastUnpaid.length} ship days recorded. Wages paid for two days, missed for the rest, then the Flare chip lit and the reserve moved to both berth accounts.</p>
      {(G.allotment || G.relay) && (
        <div className="mt-8"><h3 className="mb-3 text-[24px]">{tr('Also recorded on mainnet')}</h3>
          <Plate><ol className="divide-y divide-ink/10">
            {G.relay && <li className="grid gap-1 p-4"><div className="font-semibold">{tr('Gasless sign-on: the sailor wallet held 0 OKB, the relay paid')}</div><TxLink hash={G.relay.signOn.tx} /></li>}
            {G.relay && <li className="grid gap-1 p-4"><div className="font-semibold">{tr('Gasless crew report, signed by the same sailor')}</div><TxLink hash={G.relay.testify.tx} /></li>}
            {G.allotment && <li className="grid gap-1 p-4"><div className="font-semibold">{tr('Allotment home: berth account opened')}</div><TxLink hash={G.allotment.openTx} /></li>}
            {G.allotment && <li className="grid gap-1 p-4"><div className="font-semibold">{tr('Allotment home')}: {G.allotment.amount} USD₮0</div><TxLink hash={G.allotment.transferTx} /></li>}
          </ol></Plate></div>)}
    </section>
  );
}

function Live() {
  const w = useWallet();
  const open = (DEP?.vessels ?? []).filter((x: any) => ['tern2', 'tern3'].includes(x.key));
  const [pick, setPick] = useState<string>('');
  const [lines, setLines] = useState<string[]>([]); const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);
  const log = (l: string) => setLines((x) => [...x.slice(-8), l]);
  // choose the first vessel that still has a free berth and has not lit
  const scan = usePoll(async () => {
    if (!CHEST) return [];
    return Promise.all(open.map(async (x: any) => { const id = BigInt(x.id); const vessel: any = await (await import('../lib/chain')).readChest(client, 'vessel', [id]); const berths = await Promise.all(x.berths.map((_: any, i: number) => loadBerth(id, i))); return { key: x.key, id, vessel, berths }; }));
  }, [CHEST], 6000);
  const list = scan.data ?? [];
  const usable = list.filter((x: any) => !x.vessel.abandoned && x.berths.some((b: any) => b.crew === '0x0000000000000000000000000000000000000000'));
  const chosen = list.find((x: any) => x.key === pick) ?? usable[0] ?? list[0];
  const vid = chosen?.id ?? null;
  const live = useVessel(vid);
  const logs = usePoll(async () => (vid == null ? [] : await vesselLog(vid, 12)), [String(vid)], 5000);
  if (!CHEST) return <Pending />;
  const v = live.data?.v; const prev = live.data?.preview;
  const mine = chosen?.berths.findIndex((b: any) => w.account && b.crew.toLowerCase() === w.account.toLowerCase()) ?? -1;
  const free = chosen?.berths.findIndex((b: any) => b.crew === '0x0000000000000000000000000000000000000000') ?? -1;
  const th = chosen ? [60, 45, 30, 21, 14, 7, 3, 1][Number(chosen.vessel.thCode)] : 0;

  async function act(fn: () => Promise<unknown>) {
    setBusy(true); setErr(null); setLines([]);
    try { await fn(); scan.refresh(); live.refresh(); logs.refresh(); } catch (e: any) { setErr(reason(e)); } finally { setBusy(false); }
  }
  return (
    <section aria-labelledby="live">
      <Section n="02" title="Your voyage" />
      <h2 id="live" className="mb-4 text-[30px]">{tr("Sign on and watch it light")}</h2>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <Plate tone="flare"><div className="grid gap-4 p-5">
          <label className="grid gap-1.5"><span className="label">{tr("Vessel")}</span>
            <select className="min-h-[44px] rounded-xl border border-ink/20 bg-sheet px-3" aria-label="Vessel" value={chosen?.key ?? ''} onChange={(e) => setPick(e.target.value)}>
              {list.map((x: any) => <option key={x.key} value={x.key}>{x.vessel.name}{x.vessel.abandoned ? ' (already lit)' : ''}</option>)}</select></label>
          {v ? (<>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Fact k="Unpaid days" v={`${v.unpaidDays} / ${th}`} /><Fact k="Aboard" v={`${v.aboard} of ${v.berthCount}`} />
              <Fact k="Reserve" v={usd(v.reserveLocked)} /><Fact k="Running fund" v={usd(v.running)} />
            </div>
            <details className="rounded-xl border border-ink/12 p-3"><summary className="min-h-[44px] cursor-pointer text-[14px] font-medium leading-[44px]">What do reserve, running fund and earnings mean?</summary>
              <ul className="grid gap-2 pb-2 text-[13.5px] text-ink/80">
                <li><b>{tr("Reserve:")}</b> four months of wages plus the fare home, locked per berth before anyone signs on. Only the chip's release or a normal sign-off moves it.</li>
                <li><b>{tr("Running fund:")}</b> the owner's float that pays each ship day's wage. When it stops being topped up, wages stop and unpaid days begin.</li>
                <li><b>{tr("Your earnings:")}</b> what has actually arrived in your crew account. Only this is yours to withdraw before a release.</li>
                <li><b>{tr("Time:")}</b> on real vessels a ship day is 24 hours and wages arrive once a day. The 20-second day on demo vessels is only so you can watch it happen.</li>
              </ul></details>
            <Meter value={Number(v.unpaidDays)} max={th} tone="flare" label="Unpaid days toward the threshold" />
            <div className="flex flex-wrap items-center gap-2">{v.abandoned ? <Pill v="lit">{tr("Latch lit")}</Pill> : <Pill v="notobs">{tr("Latch dark")}</Pill>}<span className="text-[13px] text-ink/70">Ship day is {Number(v.shipDay)} seconds on this vessel.</span></div>
            {w.account && w.chainOk && mine < 0 && <RelayChoice />}
            <div className="flex flex-wrap gap-3">
              {!w.account ? <button className="btn btn-flare" onClick={() => w.connect()}>Connect wallet</button>
                : !w.chainOk ? <button className="btn btn-flare" onClick={() => w.switchChain()}>Switch to X Layer</button>
                : mine >= 0 ? <span className="pill observed">You are berth {mine + 1}</span>
                : <button className="btn btn-flare" disabled={busy || free < 0 || v.abandoned} onClick={() => act(async () => { const b = await loadBerth(chosen.id, free); await signOn(w.wc!, chosen.id, free, b, log); })}>{busy ? 'Working…' : free < 0 ? 'No free berth' : v.abandoned ? 'Vessel already lit' : `Sign on to berth ${free + 1}`}</button>}
              <button className="btn btn-ghost" disabled={busy || !w.account || !w.chainOk || !prev || Number(prev[0]) === 0 || v.abandoned} onClick={() => act(async () => { await settle(w.wc!, chosen.id, log, 1); })}>Advance one ship day{prev && Number(prev[0]) > 0 ? ` (${prev[0]} due)` : ''}</button>
            </div>
            {lines.length > 0 && <ul aria-live="polite" className="num grid gap-1 text-[12.5px] text-ink/80">{lines.map((l, i) => <li key={i}>{l}</li>)}</ul>}
            {err && <Notice kind="error">{err}</Notice>}
            {w.error && <Notice kind="error">{w.error}</Notice>}
          </>) : <p className="text-[14px] text-ink/70">{live.error ?? 'Reading the chest…'}</p>}
        </div></Plate>
        <Plate><div className="p-5">
          <div className="label text-brass mb-3">Chest log · {chosen?.vessel.name ?? ''}</div>
          {(logs.data ?? []).length === 0 ? <p className="text-[14px] text-ink/65">{tr("Nothing recorded yet.")}</p> :
            <ul className="grid gap-2">{[...(logs.data ?? [])].reverse().map((r: any, i: number) => (<li key={i} className="flex flex-wrap items-baseline justify-between gap-2 border-b border-ink/8 pb-2 text-[14px]"><span>{LOG_KIND[r.kind] ?? `event ${r.kind}`}{PER_BERTH_KINDS.has(r.kind) ? ` · berth ${Number(r.berth) + 1}` : ''}</span><span className="num text-[12px] text-ink/65">{r.amount > 0n ? usd(BigInt(r.amount)) + ' · ' : ''}{new Date(Number(r.ts) * 1000).toISOString().slice(11, 19)}Z</span></li>))}</ul>}
          <p className="mt-3 text-[12.5px] text-ink/60">Read from {short(CHEST, 5)} on {NETWORK_LABEL}. <a className="link-lamp" href={explorer.addr(CHEST)} target="_blank" rel="noreferrer noopener">{tr("Open on the explorer")}</a></p>
          {mine >= 0 && <a className="btn btn-lamp btn-sm mt-3" href={`#/berth/${chosen.id}/${mine}`}>{tr("Open your berth")}</a>}
        </div></Plate>
      </div>
    </section>
  );
}
const Fact = ({ k, v }: { k: string; v: string }) => (<div className="rounded-xl border border-ink/12 bg-paper/60 p-3"><div className="label text-[10px]! text-ink/60">{k}</div><div className="num mt-1 text-[15px] font-semibold break-words">{v}</div></div>);
