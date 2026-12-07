import { DEP, CHEST, XLAYER, F } from '../lib/data';
import { AddrLink } from './ui';
import { tr } from '../i18n';
export function Footer() {
  const c = DEP?.circuits;
  return (
    <footer className="mt-10 bg-ink text-paper">
      <div className="mx-auto grid max-w-[1180px] gap-10 px-5 py-14 md:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)]">
        <div>
          <div className="flex items-center gap-3"><img src="/mark.svg" width={40} height={40} alt="" className="rounded-[10px]" /><span className="font-display text-[26px]">Kedgeline</span></div>
          <p className="mt-3 max-w-[34ch] text-[15px] text-paper/75">{tr("Four months of crew wages, on board before a sailor signs on. Built for the X Layer TapeOut Accelerate hackathon.")}</p>
          <p className="mt-4 label text-paper/60">Author 0xkinno · MIT</p>
        </div>
        <dl className="grid gap-x-8 gap-y-3 text-[13px] sm:grid-cols-2">
          <Row k="Processor" v={<AddrLink a={XLAYER.hubProcessor212} />} />
          <Row k="Wage chest" v={CHEST ? <AddrLink a={CHEST} /> : <span className="num">pending</span>} />
          <Row k="Flare circuit" v={<span className="num">#{c?.flare?.id ?? 'pending'}</span>} />
          <Row k="Gangway circuit" v={<span className="num">#{c?.gangway?.id ?? 'pending'}</span>} />
          <Row k="Harbour circuit" v={<span className="num">#{c?.harbour?.id ?? 'pending'}</span>} />
          <Row k="Site name (DeWEB)" v={<span className="num">{DEP?.site?.name ?? 'not published'}</span>} />
          <Row k="Chain" v={<span className="num">X Layer, {F?.chain?.id ?? 196}</span>} />
          <Row k="Source" v={<a className="link-lamp text-[#CFC5FF]! num" href="https://github.com/0xkinno/kedgeline" target="_blank" rel="noreferrer noopener">github.com/0xkinno/kedgeline</a>} />
          <Row k="Built with" v={<a className="link-lamp text-[#CFC5FF]!" href="https://tapekit.org" target="_blank" rel="noreferrer noopener">TapeKit</a>} />
          <Row k="Pages" v={<span className="flex flex-wrap gap-x-4">{[['Fleet', '/fleet'], ['Proof', '/proof'], ['Cases', '/cases'], ['Docs', '/docs']].map(([t, p]) => <a key={p} className="inline-flex min-h-[44px] items-center underline underline-offset-4" href={'#' + p}>{t}</a>)}</span>} />
        </dl>
      </div>
    </footer>
  );
}
const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (<div className="flex flex-wrap items-baseline gap-x-3 border-b border-paper/10 pb-2"><dt className="label w-[130px] shrink-0 text-paper/55">{k}</dt><dd className="min-w-0 break-all">{v}</dd></div>);
