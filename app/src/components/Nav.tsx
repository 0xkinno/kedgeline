import { useEffect, useState } from 'react';
import { Power, Menu, X, Compass } from 'lucide-react';
import { useWallet } from '../lib/wallet';
import { short } from '../lib/data';
import { go } from '../lib/route';
import { useLang, setLang, tr } from '../i18n';

const LINKS: [string, string][] = [['How it works', '/?s=how'], ['Voyage', '/voyage'], ['The chip', '/chip'], ['Proof', '/proof'], ['Cases', '/cases'], ['Docs', '/docs']];
export const ALL_LINKS: [string, string][] = [...LINKS, ['Fleet', '/fleet']];

export function Nav({ onTour }: { onTour: () => void }) {
  const w = useWallet();
  const lang = useLang();
  const [open, setOpen] = useState(false);
  useEffect(() => { const f = () => setOpen(false); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  const walletBtn = w.account ? (
    <div className="flex items-center gap-2">
      <button className="btn btn-ghost btn-sm num" onClick={() => (w.chainOk ? undefined : w.switchChain())} title={w.chainOk ? `Connected with ${w.walletName}` : 'Switch to X Layer'} aria-label={w.chainOk ? 'Connected account on X Layer' : 'Switch wallet to X Layer'}>
        <span className="num text-[13px]">{short(w.account, 2)}</span><span className="label text-[10px]">{w.chainOk ? 'X Layer' : 'Wrong network'}</span>
      </button>
      <button className="btn btn-ghost btn-sm px-3!" onClick={w.disconnect} aria-label="Disconnect wallet" title="Disconnect"><Power size={18} /></button>
    </div>
  ) : (
    <button className="btn btn-flare btn-sm" onClick={() => w.connect()} disabled={w.busy}>{tr(w.busy ? 'Connecting…' : 'Connect wallet')}</button>
  );
  return (
    <>
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>{tr('Skip to content')}</a>
      <nav aria-label="Primary" className="fixed left-1/2 top-3 z-50 flex h-16 w-[calc(100%-24px)] max-w-[1180px] -translate-x-1/2 items-center justify-between gap-3 rounded-[14px] border border-ink/10 bg-paper/70 px-3 backdrop-blur-xl shadow-[0_10px_30px_-18px_rgba(23,20,31,.4)] transition-shadow hover:shadow-[0_0_0_1px_rgba(107,76,246,.25),0_10px_34px_-14px_rgba(255,91,26,.35)] sm:px-4">
        <a href="#/" className="flex min-h-[44px] items-center gap-2.5" aria-label="Kedgeline home">
          <img src="/mark.svg" alt="" width={36} height={36} className="rounded-[9px]" />
          <span className="font-display text-[22px] font-semibold tracking-[-0.02em]">Kedgeline</span>
        </a>
        <ul className="hidden items-center gap-0.5 lg:flex">
          {LINKS.map(([t, p]) => (<li key={p}><a className="flex min-h-[44px] items-center rounded-lg px-3 text-[14px] font-medium text-ink/80 hover:bg-ink/5 hover:text-ink" href={'#' + p}>{tr(t)}</a></li>))}
        </ul>
        <div className="flex items-center gap-2">
          <button className="btn btn-ghost btn-sm num" onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')} aria-label={lang === 'zh' ? 'Switch language to English' : '切换为中文'} title="EN / 中文" lang={lang === 'zh' ? 'en' : 'zh-Hans'}>{lang === 'zh' ? 'EN' : '中文'}</button>
          <button className="btn btn-ghost btn-sm hidden xl:inline-flex" onClick={onTour} aria-label="Start the guided tour"><Compass size={16} />{tr('Guided tour')}</button>
          <div className="hidden sm:block">{walletBtn}</div>
          <button className="btn btn-ghost btn-sm px-3! lg:hidden" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={20} /> : <Menu size={20} />}</button>
        </div>
      </nav>
      {open && (
        <div className="fixed inset-x-3 top-[84px] z-40 rounded-[14px] border border-ink/10 bg-paper/95 p-3 backdrop-blur-xl shadow-xl lg:hidden" role="dialog" aria-label="Menu">
          <ul className="grid gap-1">
            {ALL_LINKS.map(([t, p]) => (<li key={p}><a className="flex min-h-[48px] items-center rounded-lg px-3 text-[16px] font-medium hover:bg-ink/5" href={'#' + p}>{tr(t)}</a></li>))}
            <li><button className="flex min-h-[48px] w-full items-center rounded-lg px-3 text-left text-[16px] font-medium hover:bg-ink/5" onClick={() => { setOpen(false); onTour(); }}>{tr('Guided tour')}</button></li>
          </ul>
          <div className="mt-3 border-t border-ink/10 pt-3 sm:hidden">{walletBtn}</div>
        </div>
      )}
      <WalletPicker />
    </>
  );
}

function WalletPicker() {
  const w = useWallet();
  if (!w.picker) return null;
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-ink/50 p-4" role="dialog" aria-modal="true" aria-label="Choose a wallet" onClick={() => w.openPicker(false)}>
      <div className="plate w-full max-w-[420px] p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-1 flex items-center justify-between"><h2 className="text-[26px]">Connect a wallet</h2><button className="btn btn-ghost btn-sm px-3!" onClick={() => w.openPicker(false)} aria-label="Close"><X size={18} /></button></div>
        <p className="mb-4 text-[14px] text-ink/70">Kedgeline runs on X Layer, chain 196. The app switches your wallet to it.</p>
        {w.wallets.length === 0 ? (
          <p className="rounded-xl border border-ink/15 p-4 text-[14px]">No wallet was found in this browser. Install OKX Wallet, MetaMask or Rabby, then reload. The rest of the app works without one.</p>
        ) : (
          <ul className="grid gap-2">
            {w.wallets.map((x) => (
              <li key={x.info.uuid}><button className="flex min-h-[52px] w-full items-center gap-3 rounded-xl border border-ink/15 bg-sheet px-4 text-left font-medium hover:border-lamp" onClick={() => w.connect(x)}>
                {x.info.icon ? <img src={x.info.icon} alt="" width={28} height={28} /> : <span className="grid h-7 w-7 place-items-center rounded-md bg-ink text-[11px] text-paper">{x.info.name.slice(0, 2)}</span>}{x.info.name}
              </button></li>
            ))}
          </ul>
        )}
        {w.error && <p role="alert" className="mt-3 text-[14px] text-mayday">{w.error}</p>}
      </div>
    </div>
  );
}
export { go };
