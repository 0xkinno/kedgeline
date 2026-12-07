import { useState } from 'react';
import { encodeAbiParameters, parseAbiParameters, keccak256, toHex, parseUnits } from 'viem';
import { Page, H1, Lede, Plate, Pill, Notice, Pending, Section } from '../components/ui';
import { CHEST, XLAYER, usd } from '../lib/data';
import { client, chestAbi, circuitsAbi, readChest } from '../lib/chain';
import { transistorsAbi } from '@root/chain/abis';
import { usePoll } from '../lib/hooks';
import { useWallet } from '../lib/wallet';
import { registerVessel, lockReserve, fundRunning, withdrawSurplus, reason } from '../lib/actions';
import { TERMS_HASH } from '@root/chain/eip712';
import { compileBerth } from '@root/chips/berth';
import { encode } from '@root/core/tap02';
import { TH } from '../lib/chip';

const ZERO = '0x0000000000000000000000000000000000000000';
export default function Fleet() {
  const w = useWallet();
  const fleet = usePoll(async () => {
    if (!CHEST) return [];
    const n = Number(await readChest(client, 'vesselCount'));
    const rows = await Promise.all(Array.from({ length: n }, (_, k) => readChest(client, 'vessel', [BigInt(k + 1)]).then((v) => ({ id: BigInt(k + 1), v }))));
    return rows;
  }, [CHEST], 8000);
  if (!CHEST) return <Page><Pending /></Page>;
  const mine = (fleet.data ?? []).filter((r: any) => w.account && r.v.owner.toLowerCase() === w.account.toLowerCase());
  return (
    <Page>
      <div className="section-mark mb-2">Fleet</div>
      <H1>Register a vessel and lock the reserve</H1>
      <Lede>For shipowners and manning agents. Every step is one transaction from your wallet. The chest has no owner and no admin: it only enforces what you lock.</Lede>
      {!w.account ? <Plate><div className="flex flex-wrap items-center justify-between gap-4 p-6"><p className="max-w-[48ch]">Connect the wallet that will act as shipowner. Other pages stay readable without one.</p><button className="btn btn-flare" onClick={() => w.connect()}>Connect wallet</button></div></Plate> :
        !w.chainOk ? <Plate><div className="flex flex-wrap items-center justify-between gap-4 p-6"><p>This wallet is on another network.</p><button className="btn btn-flare" onClick={() => w.switchChain()}>Switch to X Layer</button></div></Plate> : (
        <div className="grid gap-6">
          <Register onDone={fleet.refresh} />
          <Section n="02" title="Your vessels" />
          {mine.length === 0 ? <Notice>No vessel is registered by this wallet yet.</Notice> : mine.map((r: any) => <VesselPanel key={String(r.id)} id={r.id} v={r.v} refresh={fleet.refresh} />)}
        </div>)}
    </Page>
  );
}

function useAct() {
  const [lines, setLines] = useState<string[]>([]); const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const log = (l: string) => setLines((x) => [...x.slice(-6), l]);
  const act = async (fn: () => Promise<unknown>, after?: () => void) => { setBusy(true); setErr(null); setLines([]); try { await fn(); after?.(); } catch (e: any) { setErr(reason(e)); } finally { setBusy(false); } };
  return { lines, err, busy, log, act };
}
const Out = ({ a }: { a: ReturnType<typeof useAct> }) => (<>
  {a.lines.length > 0 && <ul aria-live="polite" className="num grid gap-1 text-[12.5px]">{a.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>}
  {a.err && <Notice kind="error">{a.err}</Notice>}</>);

function Register({ onDone }: { onDone: () => void }) {
  const w = useWallet(); const a = useAct();
  const [name, setName] = useState('MV Example'); const [imo, setImo] = useState('9741063'); const [day, setDay] = useState('86400'); const [code, setCode] = useState(0);
  return (
    <Plate><div className="grid gap-4 p-5 sm:p-6">
      <Section n="01" title="Register a vessel" />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Vessel name"><input className="inp" value={name} maxLength={31} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="IMO number (stored as a hash)"><input className="inp num" inputMode="numeric" value={imo} onChange={(e) => setImo(e.target.value.replace(/\D/g, ''))} /></Field>
        <Field label="Ship day in seconds (86400 is a real day)"><input className="inp num" inputMode="numeric" value={day} onChange={(e) => setDay(e.target.value.replace(/\D/g, ''))} /></Field>
        <Field label="Unpaid days that light the flare"><select className="inp" value={code} onChange={(e) => setCode(+e.target.value)}>{TH.map((t, i) => <option key={i} value={i}>{t} days (code {i})</option>)}</select></Field>
      </div>
      <div><button className="btn btn-flare" disabled={a.busy || !name || !imo || !day} onClick={() => a.act(() => registerVessel(w.wc!, name, keccak256(toHex(imo)), Number(day), code, a.log), onDone)}>{a.busy ? 'Working…' : 'Register vessel'}</button></div>
      <Out a={a} />
    </div></Plate>
  );
}

function VesselPanel({ id, v, refresh }: { id: bigint; v: any; refresh: () => void }) {
  const w = useWallet(); const a = useAct();
  const [reserve, setReserve] = useState(''); const [run, setRun] = useState(''); const [out, setOut] = useState('');
  const berths = usePoll(async () => Promise.all(Array.from({ length: Number(v.berthCount) }, (_, i) => readChest(client, 'berth', [id, i]))), [String(id), Number(v.berthCount)], 8000);
  const preview = usePoll(async () => readChest(client, 'previewSettle', [id]), [String(id)], 8000);
  const done = () => { refresh(); berths.refresh(); };
  const amt = (s: string) => { try { return parseUnits(s || '0', 6); } catch { return 0n; } };
  void preview;
  return (
    <Plate tone={v.abandoned ? 'flare' : 'lamp'}><div className="grid gap-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-[26px]">{v.name}</h3>{v.abandoned ? <Pill v="lit">Flare lit</Pill> : <Pill v="observed">Active</Pill>}</div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-[14px]">
        <Tile k="Reserve locked" v={usd(v.reserveLocked)} /><Tile k="Required aboard" v={usd(v.requiredAboard)} /><Tile k="Free reserve" v={usd(v.reserveFree)} /><Tile k="Running fund" v={usd(v.running)} />
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <Field label="Lock reserve (USD₮0)"><div className="flex gap-2"><input className="inp num flex-1 min-w-0" inputMode="decimal" value={reserve} placeholder="0.00" onChange={(e) => setReserve(e.target.value)} /><button className="btn btn-lamp btn-sm" disabled={a.busy || amt(reserve) === 0n || v.abandoned} onClick={() => a.act(() => lockReserve(w.wc!, id, amt(reserve), a.log), done)}>Lock</button></div></Field>
        <Field label="Top up running fund (USD₮0)"><div className="flex gap-2"><input className="inp num flex-1 min-w-0" inputMode="decimal" value={run} placeholder="0.00" onChange={(e) => setRun(e.target.value)} /><button className="btn btn-lamp btn-sm" disabled={a.busy || amt(run) === 0n || v.abandoned} onClick={() => a.act(() => fundRunning(w.wc!, id, amt(run), a.log), done)}>Add</button></div></Field>
        <Field label="Withdraw surplus (USD₮0)"><div className="flex gap-2"><input className="inp num flex-1 min-w-0" inputMode="decimal" value={out} placeholder="0.00" onChange={(e) => setOut(e.target.value)} /><button className="btn btn-ghost btn-sm" disabled={a.busy || amt(out) === 0n} onClick={() => a.act(() => withdrawSurplus(w.wc!, id, amt(out), a.log), done)}>Withdraw</button></div></Field>
      </div>
      <p className="text-[13px] text-ink/70">{v.abandoned ? 'The latch is lit, so the chip forbids withdrawing surplus and the chest refuses more funding.' : v.surplusOk ? 'The chip allows surplus withdrawal now: no one is overdue.' : 'The chip forbids surplus withdrawal while any wage day is unpaid.'}</p>
      <Berths id={id} v={v} berths={berths.data ?? []} done={done} />
      <Out a={a} />
    </div></Plate>
  );
}

function Berths({ id, v, berths, done }: { id: bigint; v: any; berths: any[]; done: () => void }) {
  const w = useWallet(); const a = useAct();
  const [monthly, setMonthly] = useState('0.06'); const [fare, setFare] = useState('0.012'); const [term, setTerm] = useState('330');
  const addBerth = async () => {
    const m = parseUnits(monthly, 6), f = parseUnits(fare, 6);
    const cpu = XLAYER.hubProcessor212 as `0x${string}`; const wc = w.wc!; const owner = wc.account!.address;
    const tr = (await client.readContract({ address: cpu, abi: circuitsAbi, functionName: 'transistors' })) as `0x${string}`;
    const [mp, pf, fee, nextId] = await Promise.all([
      client.readContract({ address: tr, abi: transistorsAbi, functionName: 'mintPrice' }) as Promise<bigint>,
      client.readContract({ address: tr, abi: transistorsAbi, functionName: 'protocolFee' }) as Promise<bigint>,
      client.readContract({ address: cpu, abi: circuitsAbi, functionName: 'TAPEOUT_FEE' }) as Promise<bigint>,
      client.readContract({ address: cpu, abi: circuitsAbi, functionName: 'nextId' }) as Promise<bigint>,
    ]);
    a.log('Step 1 of 3: mint one NAND transistor…');
    let h = await wc.writeContract({ address: tr, abi: transistorsAbi, functionName: 'mint', args: [0n, 1n], value: mp + pf, chain: wc.chain, account: wc.account! } as never); await client.waitForTransactionReceipt({ hash: h });
    a.log('Step 2 of 3: tape out the berth chip…');
    h = await wc.writeContract({ address: cpu, abi: circuitsAbi, functionName: 'tapeout', args: [toHex(encode(compileBerth().recs)), 1, 1], value: fee, chain: wc.chain, account: wc.account! } as never); await client.waitForTransactionReceipt({ hash: h });
    const tokenId = nextId;
    a.log(`Step 3 of 3: hand chip #${tokenId} to the chest for this vessel…`);
    const data = encodeAbiParameters(parseAbiParameters('uint256, uint128, uint128, uint32, bytes32'), [id, m, f, Number(term), TERMS_HASH]);
    h = await wc.writeContract({ address: cpu, abi: circuitsAbi, functionName: 'safeTransferFrom', args: [owner, CHEST!, tokenId, data], chain: wc.chain, account: wc.account! } as never); await client.waitForTransactionReceipt({ hash: h });
    a.log('Berth added.');
  };
  return (
    <div className="grid gap-3 border-t border-ink/10 pt-4">
      <div className="label text-brass">Berths ({berths.length})</div>
      {berths.map((b: any, i: number) => (<div key={i} className="flex flex-wrap items-center justify-between gap-2 text-[14px]"><span>Berth {i + 1} · {usd(b.monthlyWage)} a month</span><span className="flex items-center gap-3">{b.crew === ZERO ? <Pill v="notobs">open</Pill> : <Pill v="observed">crewed</Pill>}<a className="link-lamp min-h-[24px]" href={`#/berth/${id}/${i}`}>Open</a></span></div>))}
      {!v.abandoned && (
        <div className="grid gap-3 rounded-xl border border-ink/12 p-3 sm:grid-cols-4">
          <Field label="Monthly wage"><input className="inp num" value={monthly} onChange={(e) => setMonthly(e.target.value)} /></Field>
          <Field label="Fare home"><input className="inp num" value={fare} onChange={(e) => setFare(e.target.value)} /></Field>
          <Field label="Term, ship days"><input className="inp num" value={term} onChange={(e) => setTerm(e.target.value.replace(/\D/g, ''))} /></Field>
          <div className="flex items-end"><button className="btn btn-lamp btn-sm w-full" disabled={a.busy} onClick={() => a.act(addBerth, done)}>{a.busy ? 'Working…' : 'Add a berth (3 steps)'}</button></div>
          <p className="text-[12px] text-ink/65 sm:col-span-4">The monthly wage must divide by 30 base units so a day wage is exact. Adding a berth mints one NAND, tapes out the berth chip on processor #212 and gives it to the chest.</p>
        </div>)}
      <Out a={a} />
    </div>
  );
}
const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (<label className="grid gap-1.5"><span className="label">{label}</span>{children}</label>);
const Tile = ({ k, v }: { k: string; v: string }) => (<div className="rounded-xl border border-ink/12 bg-paper/60 p-3"><div className="label text-[10px]! text-ink/60">{k}</div><div className="num mt-1 text-[14px] font-semibold break-words">{v}</div></div>);
void chestAbi;
