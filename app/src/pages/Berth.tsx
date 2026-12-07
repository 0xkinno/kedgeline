import { tr } from '../i18n';
import { useState } from 'react';
import { Page, H1, Lede, Plate, Pill, Section, Notice, Pending, Meter, AddrLink, RelayChoice } from '../components/ui';
import { DEP, CHEST, usd, vesselById, XLAYER, short } from '../lib/data';
import { STATUS, usdtBalance, loadInbox, LOG_KIND, PER_BERTH_KINDS } from '../lib/chain';
import { useVessel, useBerth, usePoll, vesselLog } from '../lib/hooks';
import { useWallet } from '../lib/wallet';
import { allotmentHome, requestRepatriation, signTestimony, submitTestimony, reason, claimPending } from '../lib/actions';
import { circuitsAbi } from '../lib/chain';
import { client } from '../lib/chain';

const TH = [60, 45, 30, 21, 14, 7, 3, 1];
export function useBerthData(vessel: string, i: number) {
  const id = BigInt(vessel);
  const v = useVessel(id); const b = useBerth(id, i);
  const bal = usePoll(async () => (b.data ? usdtBalance(b.data.account) : 0n), [b.data?.account], 6000);
  const holder = usePoll(async () => (b.data ? ((await client.readContract({ address: b.data.circuits, abi: circuitsAbi, functionName: 'ownerOf', args: [b.data.tokenId] })) as `0x${string}`) : null), [b.data?.account], 8000);
  const inbox = usePoll(async () => (b.data ? loadInbox(b.data.account) : []), [b.data?.account], 10000);
  const logs = usePoll(async () => (await vesselLog(id, 40)).filter((r) => PER_BERTH_KINDS.has(r.kind) ? Number(r.berth) === i : true), [vessel, i], 8000);
  return { id, v: v.data?.v, preview: v.data?.preview, b: b.data, bal: bal.data ?? 0n, holder: holder.data, inbox: inbox.data ?? [], logs: logs.data ?? [], error: v.error ?? b.error, refresh: () => { v.refresh(); b.refresh(); bal.refresh(); holder.refresh(); logs.refresh(); } };
}

export default function Berth({ vessel, index }: { vessel: string; index: number }) {
  const w = useWallet();
  if (!CHEST) return <Page><Pending /></Page>;
  const meta = vesselById(vessel);
  if (!meta) return <Page><Notice kind="error">No vessel {vessel} is recorded in this deployment.</Notice></Page>;
  return <BerthView vessel={vessel} index={index} wallet={w} name={meta.name} />;
}

function BerthView({ vessel, index, wallet: w, name }: { vessel: string; index: number; wallet: ReturnType<typeof useWallet>; name: string }) {
  const d = useBerthData(vessel, index);
  const [lines, setLines] = useState<string[]>([]); const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const [fam, setFam] = useState<Record<string, boolean>>({ b: true, p: true, a: true });
  const [sigs, setSigs] = useState(''); const [mySig, setMySig] = useState<string | null>(null);
  const log = (l: string) => setLines((x) => [...x.slice(-6), l]);
  async function act(fn: () => Promise<unknown>) { setBusy(true); setErr(null); setLines([]); try { await fn(); d.refresh(); } catch (e: any) { setErr(reason(e)); } finally { setBusy(false); } }
  const { v, b } = d;
  if (!v || !b) return <Page><p>{d.error ?? 'Reading the chest…'}</p></Page>;
  const share = 4n * b.monthlyWage + b.fare;
  const status = STATUS[Number(b.status)];
  const aboard = Number(b.status) === 2, released = Number(b.status) === 4;
  const th = TH[Number(v.thCode)];
  const isHolder = !!w.account && !!d.holder && d.holder.toLowerCase() === w.account.toLowerCase();
  const need = v.abandoned ? 0 : th - Number(v.unpaidDays);
  const paidRows = d.logs.filter((r: any) => r.kind === 6);
  const lastPaid: any = paidRows.reduce((a: any, r: any) => (!a || Number(r.ts) > Number(a.ts) ? r : a), null);
  const lastPaidText = lastPaid ? new Date(Number(lastPaid.ts) * 1000).toISOString().replace('T', ' ').slice(0, 16) + ' UTC' : 'none yet';
  const famLink = `${window.location.origin}${window.location.pathname}#/family/${vessel}/${index}?show=${Object.keys(fam).filter((k) => fam[k]).join('') || 'none'}`;
  const today = Math.floor((Date.now() / 1000 - Number(v.created)) / Number(v.shipDay));
  return (
    <Page>
      <div className="section-mark mb-2">Berth {index + 1} · {name}</div>
      <H1>{released ? 'The guarantee was released' : aboard ? 'Four months are on board' : 'This berth is ' + status.toLowerCase()}</H1>
      <Lede>{released ? 'The chip lit and the reserve moved to this berth account.' : aboard ? 'The reserve for this berth is locked in the chest. Wages arrive daily while the vessel keeps paying.' : 'Sign on from the voyage page to take this berth.'}</Lede>
      <div className="mb-5 mt-6 grid gap-3 sm:grid-cols-3" aria-label="Your money at a glance">
        <div className="rounded-2xl border border-ink/12 bg-paper p-4"><div className="label text-brass mb-1">What is my money?</div><div className="num text-[15px] leading-6">Secured on board {usd(aboard ? share : 0n)}<br />In your crew account {usd(d.bal)}<br />Ready to send home {usd(d.bal)}</div></div>
        <div className="rounded-2xl border border-ink/12 bg-paper p-4"><div className="label text-brass mb-1">What am I owed?</div><div className="num text-[15px] leading-6">Unpaid {v.unpaidDays} {Number(v.unpaidDays) === 1 ? 'day' : 'days'}, {usd(BigInt(v.unpaidDays) * b.dayWage)}<br />Daily pay {usd(b.dayWage)}<br />Last paid {lastPaidText}</div></div>
        <div className="rounded-2xl border border-ink/12 bg-paper p-4"><div className="label text-brass mb-1">What happens next?</div><div className="text-[15px] leading-6">{released ? 'The reserve is in your crew account. Send it home when you are ready.' : v.abandoned ? 'The flare is lit. Release follows.' : aboard ? `Next wage arrives with the next ship day. ${need} more unpaid ${need === 1 ? 'day' : 'days'} lights the flare.` : 'Sign on from the voyage page.'}</div></div>
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Plate tone={released || v.abandoned ? 'flare' : 'lamp'}><div className="grid gap-5 p-5 sm:p-7">
          <div>
            <div className="label text-brass mb-1">Reserve on board</div>
            <div className="num text-[34px] font-semibold leading-tight break-words">{usd(released ? d.bal : aboard ? share : 0n)}</div>
            <div className="mt-3"><Meter value={aboard || released ? 4 : 0} max={4} tone={released ? 'flare' : 'signal'} label="Months of wages on board" /></div>
            <div className="mt-1.5 flex justify-between text-[13px]"><span className="num">{aboard || released ? '4 / 4' : '0 / 4'} months</span><span>{released ? <Pill v="lit">Released</Pill> : <Pill v={aboard ? 'observed' : 'notobs'}>{status}</Pill>}</span></div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Tile k="Daily pay" v={usd(b.dayWage)} /><Tile k="Days aboard" v={b.signedOn > 0 ? String(Math.max(0, Math.floor((Date.now() / 1000 - Number(b.signedOn)) / Number(v.shipDay)))) : '0'} />
            <Tile k="Unpaid days" v={`${v.unpaidDays} / ${th}`} /><Tile k="Latch" v={v.abandoned ? 'Lit' : 'Dark'} />
          </div>
          {!v.abandoned && aboard && <p className="text-[14px] text-ink/75">{need} more unpaid ship {need === 1 ? 'day' : 'days'} would light the flare. Ship day {today} of the vessel.</p>}
          <div className="grid gap-1 text-[13px]"><div className="flex flex-wrap items-baseline gap-2"><span className="label w-[110px] text-ink/60">Crew account</span><AddrLink a={b.account} label={short(b.account, 8)} /></div>
            <div className="flex flex-wrap items-baseline gap-2"><span className="label w-[110px] text-ink/60">Crew</span>{b.crew === '0x0000000000000000000000000000000000000000' ? <span>none yet</span> : <AddrLink a={b.crew} label={short(b.crew, 8)} />}</div>
            <div className="flex flex-wrap items-baseline gap-2"><span className="label w-[110px] text-ink/60">In account</span><span className="num">{usd(d.bal)}</span></div></div>
          <div className="flex flex-wrap gap-3 no-print">
            <button className="btn btn-flare" disabled={busy || !isHolder || d.bal === 0n || !w.chainOk} onClick={() => act(() => allotmentHome(w.wc!, b.circuits, b.tokenId, b.account, w.account!, d.bal, log))}>Allotment home</button>
            <button className="btn btn-lamp" disabled={busy || !isHolder || !aboard || !w.chainOk} onClick={() => act(() => requestRepatriation(w.wc!, d.id, index, log))}>Request repatriation</button>
            <button className="btn btn-lamp" disabled={busy || !isHolder || !aboard || !w.chainOk} onClick={() => act(async () => { setMySig(await signTestimony(w.wc!, d.id, 1, today, index)); log('Signed. Share this signature with the other crew.'); })}>Send crew report</button>
            <a className="btn btn-ghost" href={`#/statement/${vessel}/${index}`}>Statement</a>
            <a className="btn btn-ghost" href={`#/family/${vessel}/${index}`}>Family view</a>
          </div>
          <p className="text-[12.5px] text-ink/65">Cost of sending money home: about 0.0013 OKB per move (the TapeOut protocol fee) plus gas of a few millionths of an OKB, and a one-time 0.08 OKB the first time to open the crew account. Allotment home moves the crew account's USD₮0 to your wallet. The first time, the berth account has to be opened, which costs a 0.08 OKB fee set by TapeOut, and every move carries a 0.0013 OKB protocol fee. Wages themselves arrive free of fees.</p>
          {!w.account && <p className="text-[13px] text-ink/70">{tr("Connect the wallet that holds this berth to use the buttons. Everything on this page is public to read.")}</p>}
          {w.account && !isHolder && <p className="text-[13px] text-ink/70">{tr("The connected wallet does not hold this berth, so the action buttons are off.")}</p>}
          {lines.length > 0 && <ul aria-live="polite" className="num grid gap-1 text-[12.5px]">{lines.map((l, i) => <li key={i}>{l}</li>)}</ul>}
          {err && <Notice kind="error">{err}</Notice>}
          {mySig && <div className="grid gap-2"><div className="label">Your crew report signature (ship day {today})</div><textarea readOnly className="num min-h-[88px] w-full rounded-xl border border-ink/20 bg-paper p-2 text-[11px]" value={JSON.stringify({ vessel, berth: index, kind: 1, day: today, sig: mySig })} aria-label="Your crew report signature" /></div>}
          <details className="rounded-xl border border-ink/12 p-3"><summary className="min-h-[44px] cursor-pointer text-[14px] font-medium leading-[44px]">Share a family link</summary>
            <p className="mb-2 text-[13px] text-ink/70">{tr("Choose what your family sees. The link opens a read-only page and never needs your keys. The chest is a public ledger, so this chooses what the page shows; it does not hide the chain itself.")}</p>
            <div className="mb-2 flex flex-wrap gap-4 text-[14px]">{([['b', 'Balance held'], ['p', 'Wage payments'], ['a', 'Allotments sent']] as const).map(([k, l]) => (<label key={k} className="flex min-h-[44px] items-center gap-2"><input type="checkbox" checked={fam[k]} onChange={(e) => setFam({ ...fam, [k]: e.target.checked })} />{l}</label>))}</div>
            <textarea readOnly className="num min-h-[60px] w-full rounded-xl border border-ink/20 bg-paper p-2 text-[11px]" aria-label="Family link" value={famLink} onFocus={(e) => e.currentTarget.select()} />
            <button className="btn btn-ghost btn-sm mt-2" onClick={() => navigator.clipboard?.writeText(famLink)}>Copy link</button></details>
          <RelayChoice />
          <details className="rounded-xl border border-ink/12 p-3"><summary className="min-h-[44px] cursor-pointer text-[14px] font-medium leading-[44px]">{tr("Submit crew reports from several berths")}</summary>
            <p className="mb-2 text-[13px] text-ink/70">{tr("Paste one signature object per line. The chest lights the flare when more than half of the crew aboard have reporteded.")}</p>
            <textarea className="num min-h-[100px] w-full rounded-xl border border-ink/20 bg-paper p-2 text-[11px]" aria-label="Crew report signatures" value={sigs} onChange={(e) => setSigs(e.target.value)} />
            <button className="btn btn-ghost btn-sm mt-2" disabled={busy || !w.account || !sigs.trim()} onClick={() => act(async () => { const rows = sigs.trim().split('\n').map((l) => JSON.parse(l)); await submitTestimony(w.wc!, d.id, rows[0].kind, rows[0].day, rows.map((r) => ({ berthIndex: r.berth, sig: r.sig })), log); })}>{tr("Submit crew reports")}</button></details>
          {d.preview && Number(d.preview[0]) === 0 && d.bal === 0n && <span />}
        </div></Plate>
        <div className="grid content-start gap-5">
          <Plate><div className="p-5"><div className="label text-brass mb-3">{tr("Harbour notices")}</div>
            {d.inbox.length === 0 ? <p className="text-[14px] text-ink/65">{tr("No notices yet. The chest sends one through DeWebHub when wages are overdue and when the reserve is released.")}</p> :
              <ul className="grid gap-2">{d.inbox.map((n: any) => (<li key={n.index} className="rounded-xl border border-ink/12 p-3 text-[13px]"><div className="num text-ink/70">#{n.index + 1} · block {String(n.blockNumber ?? '')}</div><div className="num mono-wrap text-[11.5px]">digest {String(n.digest ?? '').slice(0, 22)}…</div></li>))}</ul>}
          </div></Plate>
          <Plate><div className="p-5"><div className="label text-brass mb-3">{tr("This berth in the log")}</div>
            <ul className="grid gap-2">{[...d.logs].reverse().slice(0, 10).map((r: any, i: number) => (<li key={i} className="flex justify-between gap-2 text-[13.5px]"><span>{LOG_KIND[r.kind]}</span><span className="num text-[12px] text-ink/60">{new Date(Number(r.ts) * 1000).toISOString().slice(5, 16).replace('T', ' ')}Z</span></li>))}</ul></div></Plate>
          <p className="text-[12px] text-ink/60">Pull credit: if a transfer was ever frozen by the token, the amount waits in the chest for this account. <button className="link-lamp min-h-[24px]" onClick={() => w.account && act(() => claimPending(w.wc!, b.account, log))}>{tr("Claim pending credit")}</button></p>
        </div>
      </div>
      <span className="sr-only">{XLAYER.chainId}</span>
    </Page>
  );
}
const Tile = ({ k, v }: { k: string; v: string }) => (<div className="rounded-xl border border-ink/12 bg-paper/60 p-3"><div className="label text-[10px]! text-ink/60">{k}</div><div className="num mt-1 text-[15px] font-semibold break-words">{v}</div></div>);
void Section; void DEP;
