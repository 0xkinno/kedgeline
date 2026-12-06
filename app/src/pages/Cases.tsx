import { useMemo, useState } from 'react';
import { Page, H1, Lede, Plate, Section } from '../components/ui';
import { G, F, nf } from '../lib/data';

const COVER = 4;
export default function Cases() {
  const [q, setQ] = useState(''); const [sort, setSort] = useState<'months' | 'seafarers' | 'year'>('months'); const [page, setPage] = useState(0);
  const rows: any[] = G.cases;
  const full = rows.filter((r) => r.months != null && r.seafarers != null);
  const byYear = useMemo(() => {
    const m = new Map<string, { covered: number; beyond: number }>();
    for (const r of full) { const y = r.year || 'n/a'; const e = m.get(y) ?? { covered: 0, beyond: 0 }; e.covered += Math.min(r.months, COVER) * r.seafarers; e.beyond += Math.max(0, r.months - COVER) * r.seafarers; m.set(y, e); }
    return [...m.entries()].filter(([y]) => y !== 'n/a').sort();
  }, [full]);
  const max = Math.max(...byYear.map(([, e]) => e.covered + e.beyond), 1);
  const list = useMemo(() => rows.filter((r) => !q || (r.vessel + ' ' + r.flag + ' ' + r.country + ' ' + r.imo).toLowerCase().includes(q.toLowerCase())).sort((a, b) => sort === 'months' ? (b.months ?? -1) - (a.months ?? -1) : sort === 'seafarers' ? (b.seafarers ?? -1) - (a.seafarers ?? -1) : Number(b.year || 0) - Number(a.year || 0)), [rows, q, sort]);
  const per = 25, pages = Math.ceil(list.length / per);
  const c = F.cases;
  return (
    <Page wide>
      <div className="section-mark mb-2">Cases</div>
      <H1>{nf(c.replayed)} real abandonment cases</H1>
      <Lede>The ITF publishes an open list of abandoned ships. Each case with a known number of months and crew was replayed through the Flare chip, day by day, with no wages paid. Source: <a className="link-lamp" href={c.source} target="_blank" rel="noreferrer noopener">ITF abandonment list</a>, retrieved {c.retrieved}.</Lede>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[[nf(c.replayed), `of ${nf(c.rows)} listed cases had months and crew figures`], [nf(c.seafarers), 'seafarers in those cases'], [nf(c.crewMonthsOwed), 'crew-months of wages owed'], [`${c.coveredShare}%`, `fit inside four months of cover (${nf(c.crewMonthsCovered)} crew-months)`]].map(([a, b]) => (<Plate key={b}><div className="p-5"><div className="num text-[28px] font-semibold">{a}</div><p className="mt-1 text-[14px] text-ink/70">{b}</p></div></Plate>))}
      </div>
      <div className="h-10" /><Section n="01" title="Months owed against months covered" />
      <Plate><div className="p-5 sm:p-6">
        <svg viewBox="0 0 640 260" role="img" aria-label="Crew-months owed per reported year, split into covered by four months of cover and beyond it" className="block h-auto w-full">
          {byYear.map(([y, e], i) => { const bw = 70, gap = 28, x = 30 + i * (bw + gap), hC = (e.covered / max) * 190, hB = (e.beyond / max) * 190; return (<g key={y}>
            <rect x={x} y={220 - hC} width={bw} height={hC} fill="#0E7C66" /><rect x={x} y={220 - hC - hB} width={bw} height={hB} fill="#17141F" fillOpacity=".35" />
            <text x={x + bw / 2} y="242" textAnchor="middle" fontFamily="Martian Mono Variable, monospace" fontSize="11" fill="#17141F">{y}</text>
            <text x={x + bw / 2} y={212 - hC - hB} textAnchor="middle" fontFamily="Martian Mono Variable, monospace" fontSize="10" fill="#17141F">{nf(Math.round(e.covered + e.beyond))}</text></g>); })}
          <line x1="24" y1="220" x2="620" y2="220" stroke="#17141F" strokeOpacity=".4" />
        </svg>
        <div className="mt-2 flex flex-wrap gap-5 text-[13px]"><span className="flex items-center gap-2"><i className="inline-block h-3 w-3 bg-signal" />Covered by four months of cover</span><span className="flex items-center gap-2"><i className="inline-block h-3 w-3 bg-ink/35" />Owed beyond four months</span></div>
        <p className="mt-3 text-[13px] text-ink/65">Crew-months are months owed times seafarers, by the year the case was reported.</p>
      </div></Plate>
      <div className="h-10" /><Section n="02" title="What the replay found" />
      <Plate tone="flare"><div className="grid gap-3 p-5 text-[16px] leading-[26px] sm:p-6">
        <p>All {nf(c.litByCounter)} replayed cases reach the 60-day threshold by counter alone, because the list only includes ships whose crews were owed two months or more. The smallest listed figure is two months.</p>
        <p>{nf(c.casesFullyCovered)} of {nf(c.replayed)} cases owe four months or less, so the reserve would have covered all of their wages. The other {nf(c.replayed - c.casesFullyCovered)} owe more than four months, and the reserve covers the first four.</p>
        <p>{nf(c.noMonthsData)} listed rows have no months figure and one has no crew count. They are shown below and left out of the totals.</p>
      </div></Plate>
      <div className="h-10" /><Section n="03" title="The list" />
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <input aria-label="Search cases" className="inp max-w-[320px]" placeholder="Search vessel, flag or IMO" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} />
        <select aria-label="Sort cases" className="inp max-w-[220px]" value={sort} onChange={(e) => setSort(e.target.value as never)}><option value="months">Most months owed</option><option value="seafarers">Most seafarers</option><option value="year">Newest</option></select>
      </div>
      <Plate><div className="scroll-x p-2 sm:p-4"><table className="t"><thead><tr><th>Vessel</th><th>IMO</th><th>Flag</th><th>Country</th><th className="text-right">Months</th><th className="text-right">Seafarers</th><th>Reported</th></tr></thead><tbody>
        {list.slice(page * per, page * per + per).map((r, i) => (<tr key={i}><td>{r.vessel}</td><td className="num">{r.imo}</td><td>{r.flag}</td><td>{r.country}</td><td className="num text-right">{r.months ?? 'n/a'}</td><td className="num text-right">{r.seafarers ?? 'n/a'}</td><td className="num whitespace-nowrap">{r.reported}</td></tr>))}
      </tbody></table></div></Plate>
      <div className="mt-3 flex items-center gap-3"><button className="btn btn-ghost btn-sm" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button><span className="num text-[13px]">Page {page + 1} of {Math.max(1, pages)}</span><button className="btn btn-ghost btn-sm" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>Next</button></div>
    </Page>
  );
}
