import { Page, H1, Lede, Plate, Pill, Notice, Pending } from '../components/ui';
import { CHEST, vesselById, usd } from '../lib/data';
import { useBerthData } from './Berth';
import { STATUS } from '../lib/chain';

export default function Family({ vessel, index }: { vessel: string; index: number }) {
  if (!CHEST) return <Page><Pending /></Page>;
  if (!vesselById(vessel)) return <Page><Notice kind="error">No vessel {vessel} is recorded in this deployment.</Notice></Page>;
  return <FamilyView vessel={vessel} index={index} />;
}
function FamilyView({ vessel, index }: { vessel: string; index: number }) {
  const d = useBerthData(vessel, index);
  const { v, b } = d;
  if (!v || !b) return <Page><p className="text-[20px]">{d.error ?? 'Reading the chest…'}</p></Page>;
  const aboard = Number(b.status) === 2, released = Number(b.status) === 4;
  const lastPaid = [...d.logs].reverse().find((r: any) => r.kind === 6);
  const share = 4n * b.monthlyWage + b.fare;
  return (
    <Page>
      <div className="section-mark mb-2">Family view · {v.name}</div>
      <H1>{released ? 'The guarantee has been released to the crew' : aboard ? 'Four months of wages are on board' : 'This berth is ' + STATUS[Number(b.status)].toLowerCase()}</H1>
      <Lede>No wallet is needed to read this page. It shows what the chest holds for one berth.</Lede>
      <Plate tone={released ? 'flare' : 'lamp'}><div className="grid gap-6 p-6 sm:p-10">
        <div><div className="label text-brass">Held for this berth</div><div className="num text-[44px] font-semibold leading-tight sm:text-[60px]">{usd(aboard || released ? share : 0n)}</div></div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Big k="Last wage received" v={lastPaid ? new Date(Number(lastPaid.ts) * 1000).toISOString().slice(0, 10) : 'none yet'} />
          <Big k="Missed days now" v={String(v.unpaidDays)} />
          <Big k="Status" v={released ? 'Released' : v.abandoned ? 'Flare lit' : aboard ? 'Guaranteed' : STATUS[Number(b.status)]} />
        </div>
        <div>{released || v.abandoned ? <Pill v="lit">Abandonment rule met</Pill> : <Pill v="observed">Reserve locked</Pill>}</div>
        <a className="link-lamp text-[16px]" href={`#/berth/${vessel}/${index}`}>Open the sailor's berth page</a>
      </div></Plate>
    </Page>
  );
}
const Big = ({ k, v }: { k: string; v: string }) => (<div><div className="label text-ink/60">{k}</div><div className="mt-1 text-[24px] font-display font-semibold leading-tight">{v}</div></div>);
