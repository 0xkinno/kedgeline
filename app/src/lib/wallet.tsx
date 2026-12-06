import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { createWalletClient, custom, type WalletClient } from 'viem';
import { xlayer } from './chain';
import { XLAYER } from './data';

export interface Eip1193 { request: (a: { method: string; params?: unknown[] }) => Promise<any>; on?: (e: string, f: (...a: any[]) => void) => void; removeListener?: (e: string, f: (...a: any[]) => void) => void }
export interface Discovered { info: { uuid: string; name: string; icon: string; rdns: string }; provider: Eip1193 }
interface Ctx {
  wallets: Discovered[]; account: `0x${string}` | null; chainOk: boolean; wc: WalletClient | null; walletName: string | null; busy: boolean; error: string | null;
  connect: (w?: Discovered) => Promise<void>; disconnect: () => void; switchChain: () => Promise<void>; picker: boolean; openPicker: (v: boolean) => void;
}
const C = createContext<Ctx>(null as never);
export const useWallet = () => useContext(C);
const KEY = 'kedgeline.wallet';

export function WalletProvider({ children }: { children: ReactNode }) {
  const [wallets, setWallets] = useState<Discovered[]>([]);
  const [sel, setSel] = useState<Discovered | null>(null);
  const [account, setAccount] = useState<`0x${string}` | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picker, openPicker] = useState(false);

  useEffect(() => {
    const found = new Map<string, Discovered>();
    const on = (e: Event) => { const d = (e as CustomEvent).detail as Discovered; if (!d?.info?.uuid) return; found.set(d.info.uuid, d); setWallets(sortWallets([...found.values()])); };
    window.addEventListener('eip6963:announceProvider', on as EventListener);
    window.dispatchEvent(new Event('eip6963:requestProvider'));
    // OKX Wallet is read straight from its own namespace so another injected wallet cannot answer for it.
    const okx = (window as any).okxwallet;
    if (okx && !found.size) setWallets([{ info: { uuid: 'okx-isolated', name: 'OKX Wallet', icon: '', rdns: 'com.okex.wallet' }, provider: okx }]);
    else if (okx && ![...found.values()].some((w) => /okx|okex/i.test(w.info.rdns + w.info.name))) setWallets(sortWallets([...found.values(), { info: { uuid: 'okx-isolated', name: 'OKX Wallet', icon: '', rdns: 'com.okex.wallet' }, provider: okx }]));
    return () => window.removeEventListener('eip6963:announceProvider', on as EventListener);
  }, []);

  const bind = useCallback(async (w: Discovered, request: boolean) => {
    const accts: string[] = await w.provider.request({ method: request ? 'eth_requestAccounts' : 'eth_accounts' });
    if (!accts?.[0]) return false;
    setSel(w); setAccount(accts[0] as `0x${string}`);
    setChainId(parseInt(await w.provider.request({ method: 'eth_chainId' }), 16));
    localStorage.setItem(KEY, w.info.rdns);
    return true;
  }, []);

  // restore a previous connection without prompting
  useEffect(() => {
    const prev = localStorage.getItem(KEY); if (!prev || sel) return;
    const w = wallets.find((x) => x.info.rdns === prev); if (w) bind(w, false).catch(() => undefined);
  }, [wallets, sel, bind]);

  useEffect(() => {
    const p = sel?.provider; if (!p?.on) return;
    const a = (xs: string[]) => { if (!xs.length) { setAccount(null); setSel(null); localStorage.removeItem(KEY); } else setAccount(xs[0] as `0x${string}`); };
    const c = (id: string) => setChainId(parseInt(id, 16));
    p.on('accountsChanged', a); p.on('chainChanged', c);
    return () => { p.removeListener?.('accountsChanged', a); p.removeListener?.('chainChanged', c); };
  }, [sel]);

  const switchChain = useCallback(async () => {
    const p = sel?.provider; if (!p) return;
    const hex = '0x' + XLAYER.chainId.toString(16);
    try { await p.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: hex }] }); }
    catch (e: any) {
      if (e?.code === 4902 || /unrecognized|not added|unknown chain/i.test(String(e?.message))) {
        await p.request({ method: 'wallet_addEthereumChain', params: [{ chainId: hex, chainName: 'X Layer', nativeCurrency: { name: 'OKB', symbol: 'OKB', decimals: 18 }, rpcUrls: [XLAYER.rpcs[0]], blockExplorerUrls: [XLAYER.explorer] }] });
      } else throw e;
    }
    setChainId(parseInt(await p.request({ method: 'eth_chainId' }), 16));
  }, [sel]);

  const connect = useCallback(async (w?: Discovered) => {
    setError(null);
    const target = w ?? (wallets.length === 1 ? wallets[0] : undefined);
    if (!target) { openPicker(true); return; }
    setBusy(true);
    try { if (await bind(target, true)) { openPicker(false); try { await target.provider.request({ method: 'eth_chainId' }).then(async (id: string) => { if (parseInt(id, 16) !== XLAYER.chainId) await switchFor(target); }); } catch (e: any) { setError(String(e?.shortMessage ?? e?.message ?? e)); } } }
    catch (e: any) { setError(e?.code === 4001 ? 'Request cancelled in the wallet.' : String(e?.shortMessage ?? e?.message ?? e)); }
    finally { setBusy(false); }
    async function switchFor(t: Discovered) {
      const hex = '0x' + XLAYER.chainId.toString(16);
      try { await t.provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: hex }] }); }
      catch (e: any) { if (e?.code === 4902 || /unrecognized|not added|unknown chain/i.test(String(e?.message))) await t.provider.request({ method: 'wallet_addEthereumChain', params: [{ chainId: hex, chainName: 'X Layer', nativeCurrency: { name: 'OKB', symbol: 'OKB', decimals: 18 }, rpcUrls: [XLAYER.rpcs[0]], blockExplorerUrls: [XLAYER.explorer] }] }); else throw e; }
      setChainId(parseInt(await t.provider.request({ method: 'eth_chainId' }), 16));
    }
  }, [wallets, bind]);

  const disconnect = useCallback(() => {
    const p = sel?.provider;
    // Ask the wallet to drop the permission when it supports it, then forget locally.
    p?.request({ method: 'wallet_revokePermissions', params: [{ eth_accounts: {} }] }).catch(() => undefined);
    setSel(null); setAccount(null); setChainId(null); localStorage.removeItem(KEY);
  }, [sel]);

  const wc = useMemo(() => (sel && account ? createWalletClient({ account, chain: xlayer, transport: custom(sel.provider as never) }) : null), [sel, account]);
  const value: Ctx = { wallets, account, chainOk: chainId === XLAYER.chainId, wc, walletName: sel?.info.name ?? null, busy, error, connect, disconnect, switchChain, picker, openPicker };
  return <C.Provider value={value}>{children}</C.Provider>;
}
const sortWallets = (w: Discovered[]) => [...w].sort((a, b) => rank(a) - rank(b));
const rank = (w: Discovered) => (/okx|okex/i.test(w.info.rdns + w.info.name) ? 0 : /metamask/i.test(w.info.rdns) ? 1 : /rabby/i.test(w.info.rdns) ? 2 : 3);
