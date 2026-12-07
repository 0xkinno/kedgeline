import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Page, H1, Plate, Notice, Pending, TxLink } from '../components/ui';
import { CHEST, DEP, vesselById, usd, short } from '../lib/data';
import { chestEvents } from '../lib/chain';
import { useBerthData } from './Berth';

const TITLE: Record<string, string> = { SignedOn: 'Signed on', DayPaid: 'Day paid', DayUnpaid: 'Day missed', Warned: 'Warning sent', FlareLit: 'Flare lit', Released: 'Reserve released', Testimony: 'Testimony', RepatriationRequested: 'Repatriation requested', RepatriationConfirmed: 'Repatriation confirmed', SignedOff: 'Signed off', ReserveLocked: 'Reserve locked', RunningFunded: 'Running fund topped up' };

export default function Statement({ vessel, index }: { vessel: string; index: number }) {
  if (!CHEST) return <Page><Pending /></Page>;
  if (!vesselById(vessel)) return <Page><Notice kind="error">No vessel {vessel} is recorded in this deployment.</Notice></Page>;
  return <View vessel={vessel} index={index} />;
}
function View({ vessel, index }: { vessel: string; index: number }) {
  const d = useBerthData(vessel, index);
  const [rows, setRows] = useState<any[] | null>(null); const [err, setErr] = useState<string | null>(null); const [qr, setQr] = useState('');
  useEffect(() => { chestEvents(BigInt(vessel), BigInt(DEP.chest.block)).then((r) => setRows(r.filter((x) => x.args.berthIndex === undefined || Number(x.args.berthIndex) === index))).catch((e) => setErr(String(e?.shortMessage ?? e?.message ?? e))); }, [vessel, index]);
  useEffect(() => { QRCode.toString(`${location.origin}/#/proof`, { type: 'svg', margin: 0, width: 96 }).then(setQr).catch(() => undefined); }, []);
  const { v, b } = d;
  return (
    <Page>
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3"><div className="section-mark">Statement</div><button className="btn btn-flare btn-sm" onClick={() => window.print()}>Print or save as PDF</button></div>
      <Plate><div className="p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div><H1>Statement of account</H1><p className="num text-[13px] text-ink/70">{v?.name} · berth {index + 1} · generated {new Date().toISOString().slice(0, 10)}</p></div>
          <div role="img" className="h-24 w-24 shrink-0 [&_svg]:h-full [&_svg]:w-full" aria-label="QR code to the proof page" dangerouslySetInnerHTML={{ __html: qr }} />
        </div>
        {b && <dl className="my-5 grid gap-2 text-[14px] sm:grid-cols-2"><Row k="Berth account" v={b.account} /><Row k="Crew" v={b.crew} /><Row k="Monthly wage" v={usd(b.monthlyWage)} /><Row k="Fare home" v={usd(b.fare)} /><Row k="Reserve for this berth" v={usd(4n * b.monthlyWage + b.fare)} /><Row k="Held in account" v={usd(d.bal)} /></dl>}
        {err && <Notice kind="error">{err}</Notice>}
        <div className="scroll-x"><table className="t"><thead><tr><th>Block</th><th>Event</th><th>Amount</th><th>Transaction</th></tr></thead><tbody>
          {(rows ?? []).map((r, i) => (<tr key={i}><td className="num">{String(r.blockNumber)}</td><td>{TITLE[r.eventName] ?? r.eventName}</td><td className="num">{r.args.amount !== undefined ? usd(BigInt(r.args.amount)) : r.args.total !== undefined ? usd(BigInt(r.args.total)) : ''}</td><td><TxLink hash={r.transactionHash} label={short(r.transactionHash, 6)} /></td></tr>))}
          {rows && rows.length === 0 && <tr><td colSpan={4} className="text-ink/60">No events for this berth yet.</td></tr>}
          {!rows && !err && <tr><td colSpan={4} className="text-ink/60">Reading chest events…</td></tr>}
        </tbody></table></div>
        <p className="mt-4 text-[12px] text-ink/60">Every row is an event of the chest on X Layer. Scan the code or open #/proof to check the chest yourself.</p>
      </div></Plate>
    </Page>
  );
}
const Row = ({ k, v }: { k: string; v: string }) => (<div className="flex flex-wrap gap-x-3"><dt className="label w-[150px] shrink-0 text-ink/60">{k}</dt><dd className="num min-w-0 break-all text-[13px]">{v}</dd></div>);
