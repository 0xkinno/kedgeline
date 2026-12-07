import { useState } from 'react';
import { keccak256 } from 'viem';
import { tr } from '../i18n';
import { Page, H1, Lede, Plate, Pill, Section, TxLink, AddrLink, Notice, Pending, type Verdict } from '../components/ui';
import { G, F, DEP, CHEST, XLAYER, nf, usd, NETWORK_LABEL, stamp } from '../lib/data';
import { clientsPerRpc, circuitsAbi, readChest, erc20Abi } from '../lib/chain';
import { askChain } from '../lib/chip';
import { pack, toHex } from '@root/core/tap02';
import { flare } from '../lib/chip';
import { encode } from '@root/core/tap02';

interface Check { label: string; v: Verdict; detail: string }

export default function Proof() {
  const [checks, setChecks] = useState<Check[]>([]); const [busy, setBusy] = useState(false); const [done, setDone] = useState<string | null>(null);
  const [lines, setLines] = useState<string[]>([]);
  const refusals = G.refusals; const v = G.voyage;
  async function verify() {
    setBusy(true); setChecks([]); setLines([]); const out: Check[] = []; const add = (c: Check) => { out.push(c); setChecks([...out]); };
    const say = (l: string) => setLines((x) => [...x.slice(-5), l]);
    try {
      say('Reading chest state from each RPC…');
      const ids = (DEP.vessels as any[]).map((x) => BigInt(x.id));
      const reads = await Promise.all(clientsPerRpc.map(async (r) => ({ url: r.url, block: await r.c.getBlockNumber(), data: await Promise.all(ids.map((id) => readChest(r.c, 'vessel', [id]))) })));
      if (reads.length < 2) add({ label: 'Two-RPC agreement', v: 'review', detail: 'Only one RPC is configured in this build.' });
      else { const j = reads.map((r) => JSON.stringify(r.data, (_k, x) => (typeof x === 'bigint' ? x.toString() : x))); const same = j.every((x) => x === j[0]); add({ label: `Two-RPC agreement on ${ids.length} vessels`, v: same ? 'observed' : 'review', detail: same ? `Identical reads from ${reads.map((r) => new URL(r.url).host).join(' and ')}, blocks ${reads.map((r) => r.block).join(' / ')}.` : 'The RPCs returned different state, most likely because they were at different blocks. Run again.' }); }
      say('Checking the Flare netlist on chain…');
      const pins: any = await readChest(clientsPerRpc[0].c, 'pins');
      const nl = (await clientsPerRpc[0].c.readContract({ address: pins.flareCpu, abi: circuitsAbi, functionName: 'netlist', args: [pins.flareId] })) as `0x${string}`;
      const onChain = keccak256(nl); const local = keccak256(toHex(encode(flare.recs)));
      add({ label: 'Flare netlist hash: chest pin, chain and local compile', v: onChain === pins.flareHash && local === onChain ? 'observed' : 'refused', detail: `${onChain.slice(0, 18)}… on chain, ${pins.flareHash.slice(0, 18)}… pinned in the chest, ${local.slice(0, 18)}… compiled here.` });
      say('Running the canary beat…');
      const cs = parseInt(pins.canary.slice(2, 4), 16), ci = parseInt(pins.canary.slice(4, 6), 16), cns = parseInt(pins.canary.slice(6, 8), 16);
      const r = await askChain(cs, ci);
      add({ label: 'Canary beat through step()', v: r.state === cns ? 'observed' : 'refused', detail: `State 0x${cs.toString(16).padStart(2, '0')} with input 0x${ci.toString(16).padStart(2, '0')} gives state 0x${r.state.toString(16).padStart(2, '0')}, outputs 0b${r.out.toString(2).padStart(6, '0')}.` });
      say('Checking chest balances…');
      const bal = (await clientsPerRpc[0].c.readContract({ address: XLAYER.usdt0 as `0x${string}`, abi: erc20Abi, functionName: 'balanceOf', args: [CHEST!] })) as bigint;
      const total = (await Promise.all(ids.map((id) => readChest(clientsPerRpc[0].c, 'vessel', [id])))).reduce((s: bigint, x: any) => s + x.reserveLocked + x.reserveFree + x.running, 0n);
      const owed = (await readChest(clientsPerRpc[0].c, 'totalOwed')) as bigint;
      add({ label: 'Chest holds at least what it owes', v: bal >= total + owed ? 'observed' : 'refused', detail: `Balance ${usd(bal)}; reserves and running funds ${usd(total)}; pending credit ${usd(owed)}.` });
      setDone(new Date().toISOString());
    } catch (e: any) { add({ label: 'Verification stopped', v: 'refused', detail: String(e?.shortMessage ?? e?.message ?? e) }); }
    finally { setBusy(false); }
  }
  return (
    <Page wide>
      <div className="section-mark mb-2">Proof</div>
      <H1>Check it yourself</H1>
      <Lede>Every number below was written by a script from files in the repository. The checks in the first panel run in your browser against X Layer right now. Network: {NETWORK_LABEL}.</Lede>
      {!CHEST ? <Pending /> : (
        <Plate tone="flare"><div className="grid gap-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-[28px]">{tr("Rebuild from chain")}</h2><button className="btn btn-flare" onClick={verify} disabled={busy}>{busy ? 'Checking…' : 'Run the checks'}</button></div>
          {lines.length > 0 && busy && <ul aria-live="polite" className="num grid gap-1 text-[12.5px]">{lines.map((l, i) => <li key={i}>{l}</li>)}</ul>}
          {checks.length > 0 && <ul className="grid gap-2">{checks.map((c, i) => (<li key={i} className="grid gap-1 rounded-xl border border-ink/12 bg-paper/60 p-3 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start sm:gap-3"><Pill v={c.v} /><div><div className="font-semibold">{c.label}</div><div className="num mono-wrap text-[12px] text-ink/70">{c.detail}</div></div></li>))}</ul>}
          {done && <p className="num text-[12px] text-ink/60">Run finished {done}.</p>}
          <p className="text-[13px] text-ink/70">The same checks run on a server at <a className="link-lamp" href="/api/verify" target="_blank" rel="noreferrer noopener">/api/verify</a> and are summarised at <a className="link-lamp" href="/api/status" target="_blank" rel="noreferrer noopener">/api/status</a>.</p>
        </div></Plate>)}
      <div className="h-12" /><Section n="02" title="FACTS" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[[`${nf(F.proof.transitions.matched)} / ${nf(F.proof.transitions.total)}`, 'Flare transitions match step()'], [`${F.proof.gangway.matched} / ${F.proof.gangway.inputs}`, 'Gangway inputs match step()'], [`${F.simulation.falseLights} and ${F.simulation.missedLights}`, `false and missed lights, ${nf(F.simulation.voyages)} voyages`], [`${F.cases.replayed} cases`, `replayed from the ITF list, ${F.cases.retrieved}`]].map(([a, b]) => (<Plate key={b}><div className="p-5"><div className="num text-[26px] font-semibold break-words">{a}</div><p className="mt-1 text-[14px] text-ink/70">{b}</p></div></Plate>))}
      </div>
      <div className="h-12" /><Section n="03" title="Transactions" />
      <Plate><div className="scroll-x p-3 sm:p-5"><table className="t"><thead><tr><th>{tr("What")}</th><th>Transaction</th><th>Status</th></tr></thead><tbody>
        {(v?.steps ?? []).filter((s: any) => s.tx).map((s: any, i: number) => (<tr key={i}><td>{s.kind}{s.day != null ? ` · day ${s.day}` : ''}</td><td>{v.network === 'mainnet' ? <TxLink hash={s.tx} /> : <span className="num mono-wrap text-[12px]">{s.tx}</span>}</td><td><Pill v={v.network === 'mainnet' ? 'observed' : 'review'} /></td></tr>))}
        {!v && <tr><td colSpan={3}>No voyage recorded yet.</td></tr>}
      </tbody></table><p className="px-3 pt-3 text-[12.5px] text-ink/65">Voyage record: {v?.vessel}, {stamp(v?.recordedAt)}, {v?.network === 'mainnet' ? 'X Layer mainnet' : 'mainnet fork rehearsal'}.</p></div></Plate>
      <div className="h-12" /><Section n="04" title="Refusals the chest and chip gave" />
      <Plate><div className="scroll-x p-3 sm:p-5"><table className="t"><thead><tr><th>{tr("Attempt")}</th><th>{tr("Decoded error")}</th><th>Transaction</th><th>{tr("Result")}</th></tr></thead><tbody>
        {(refusals?.results ?? []).filter((r: any) => r.reason).map((r: any, i: number) => (<tr key={i}><td>{r.label}</td><td className="num text-[12.5px]">{r.reason}</td><td>{refusals.network === 'mainnet' ? <TxLink hash={r.tx} /> : <span className="num text-[11.5px] mono-wrap">{String(r.tx).slice(0, 14)}…</span>}</td><td><Pill v={r.ok ? 'refused' : 'notobs'}>{r.ok ? 'refused as expected' : 'unexpected'}</Pill></td></tr>))}
      </tbody></table></div></Plate>
      <div className="h-12" /><Section n="05" title="Allotment and gasless transactions" />
      <Plate><div className="scroll-x p-3 sm:p-5"><table className="t"><thead><tr><th>{tr('What')}</th><th>{tr('Transaction')}</th></tr></thead><tbody>
        {G.allotment && <tr><td>{tr("Allotment home: berth account opened (0.08 OKB set by TapeOut)")}</td><td><TxLink hash={G.allotment.openTx} /></td></tr>}
        {G.allotment && <tr><td>Allotment home: {G.allotment.amount} USD₮0 moved to the crew wallet</td><td><TxLink hash={G.allotment.transferTx} /></td></tr>}
        {G.relay && <tr><td>{tr("Sign-on from a wallet with 0 OKB, sent by the relay")}</td><td><TxLink hash={G.relay.signOn.tx} /></td></tr>}
        {G.relay && <tr><td>{tr("Crew report from the same wallet, sent by the relay")}</td><td><TxLink hash={G.relay.testify.tx} /></td></tr>}
      </tbody></table></div></Plate>
      <div className="h-12" /><Section n="06" title="People outside the team" />
      <Plate><div className="scroll-x p-3 sm:p-5"><table className="t"><thead><tr><th>{tr("Wallet")}</th><th>{tr("Vessel and berth")}</th></tr></thead><tbody>
        {(G.community?.outside ?? []).map((o: any) => (<tr key={o.address}><td><AddrLink a={o.address} /></td><td>{o.where.map((w: any) => `${w.vessel}, berth ${w.berth + 1}`).join('; ')}</td></tr>))}
        {!G.community?.outside?.length && <tr><td colSpan={2}>{tr("None recorded yet.")}</td></tr>}
      </tbody></table><p className="px-3 pt-3 text-[12.5px] text-ink/65">Read from the chest on {stamp(G.community?.at)}: {G.community?.outsideTeam ?? 0} wallets that are not ours hold a berth chip. Team wallets are listed in data/team-wallets.json.</p></div></Plate>
      <div className="h-12" /><Section n="07" title="Addresses" />
      <Plate><dl className="grid gap-2 p-5 text-[13px] sm:grid-cols-2">
        {[['Processor #212', XLAYER.hubProcessor212], ['Wage chest', CHEST ?? ''], ['DeWebHub', XLAYER.hub], ['Container opener', XLAYER.opener], ['USD₮0', XLAYER.usdt0]].filter(([, a]) => a).map(([k, a]) => (<div key={k} className="flex flex-wrap gap-x-3"><dt className="label w-[130px] text-ink/60">{k}</dt><dd><AddrLink a={a as string} label={a as string} /></dd></div>))}
      </dl></Plate>
      {DEP?.network !== 'mainnet' && <div className="mt-6"><Notice>Mainnet addresses appear here once the deployment is recorded. Until then this page reads the rehearsal.</Notice></div>}
    </Page>
  );
}
void pack;
