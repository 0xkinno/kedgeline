import g from '../data/generated.json';
import { XLAYER } from '@root/chain/addresses';
export { XLAYER };
export const G = g as any;
export const F = G.facts;
export const useFork = import.meta.env.VITE_USE_FORK === '1';
/** The deployment the app talks to: mainnet when recorded, a local fork only when VITE_USE_FORK=1. */
export const DEP: any = useFork ? G.forkDeployment : G.deployment;
export const NETWORK_LABEL = useFork ? 'local fork of X Layer' : 'X Layer mainnet';
export const CHEST: `0x${string}` | null = DEP?.chest?.address ?? null;
export const explorer = {
  tx: (h: string) => `${XLAYER.explorer}/tx/${h}`,
  addr: (a: string) => `${XLAYER.explorer}/address/${a}`,
};
export const short = (a: string, n = 4) => (a ? `${a.slice(0, 2 + n)}…${a.slice(-n)}` : '');
export const nf = (n: number | bigint) => Number(n).toLocaleString('en-US');
export const usd = (v: bigint) => {
  const neg = v < 0n; const a = neg ? -v : v; const w = a / 1_000_000n; const f = (a % 1_000_000n).toString().padStart(6, '0').replace(/0+$/, '').padEnd(2, '0');
  return `${neg ? '-' : ''}${w.toLocaleString('en-US')}.${f} USD₮0`;
};
export const usdN = (v: bigint) => usd(v).replace(' USD₮0', '');
export const vesselByKey = (k: string) => DEP?.vessels?.find((v: any) => v.key === k);
export const vesselById = (id: string | number | bigint) => DEP?.vessels?.find((v: any) => String(v.id) === String(id));
export const stamp = (iso?: string) => (iso ? new Date(iso).toISOString().slice(0, 10) : '');
