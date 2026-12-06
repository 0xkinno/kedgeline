import { createPublicClient, fallback, http, defineChain, type PublicClient } from 'viem';
import chestAbiJson from '@root/chain/chest.abi.json';
import { circuitsAbi, hubAbi, erc20Abi } from '@root/chain/abis';
import { XLAYER, useFork, CHEST } from './data';

export const chestAbi = chestAbiJson as any;
export { circuitsAbi, hubAbi, erc20Abi };
export const xlayer = defineChain({
  id: 196, name: 'X Layer', nativeCurrency: { name: 'OKB', symbol: 'OKB', decimals: 18 },
  rpcUrls: { default: { http: useFork ? ['http://127.0.0.1:8545'] : [...XLAYER.rpcs] } },
  blockExplorers: { default: { name: 'OKLink', url: XLAYER.explorer } },
});
const urls = useFork ? ['http://127.0.0.1:8545'] : [...XLAYER.rpcs];
export const client: PublicClient = createPublicClient({ chain: xlayer, transport: fallback(urls.map((u) => http(u, { timeout: 12_000, retryCount: 1 })), { rank: false }) }) as PublicClient;
/** One client per RPC, for the two-RPC agreement read on the proof page. */
export const clientsPerRpc = urls.map((u) => ({ url: u, c: createPublicClient({ chain: xlayer, transport: http(u, { timeout: 12_000, retryCount: 1 }) }) as PublicClient }));

export const readChest = (c: PublicClient, fn: string, args: unknown[] = []) => c.readContract({ address: CHEST!, abi: chestAbi, functionName: fn, args } as never) as Promise<any>;

export async function loadVessel(id: bigint) {
  const [v, preview] = await Promise.all([readChest(client, 'vessel', [id]), readChest(client, 'previewSettle', [id]).catch(() => null)]);
  return { v, preview };
}
export async function loadBerth(id: bigint, i: number) { return readChest(client, 'berth', [id, i]); }
export async function usdtBalance(a: `0x${string}`) { return (await client.readContract({ address: XLAYER.usdt0 as `0x${string}`, abi: erc20Abi, functionName: 'balanceOf', args: [a] })) as bigint; }
export const endpointOf = (account: string) => (('0x' + ((196n << 160n) | BigInt(account)).toString(16).padStart(64, '0')) as `0x${string}`);
export async function loadInbox(account: `0x${string}`) {
  const ep = endpointOf(account);
  const n = (await client.readContract({ address: XLAYER.hub as `0x${string}`, abi: hubAbi, functionName: 'inboxCount', args: [ep] })) as bigint;
  const out: any[] = [];
  for (let i = 0n; i < n && i < 20n; i++) out.push({ index: Number(i), ...((await client.readContract({ address: XLAYER.hub as `0x${string}`, abi: hubAbi, functionName: 'inboxAt', args: [ep, i] })) as any) });
  return out;
}
export const STATUS = ['None', 'Held', 'Aboard', 'Signed off', 'Released'];
export const LOG_KIND = ['none', 'vessel registered', 'berth added', 'reserve locked', 'running fund topped up', 'signed on', 'day paid', 'day unpaid', 'warning sent', 'flare lit', 'reserve released', 'testimony', 'repatriation requested', 'repatriation confirmed', 'signed off', 'surplus withdrawn', 'chip drift'];
export const PER_BERTH_KINDS = new Set([5, 11, 12, 13, 14]);

/** Every chest event for one vessel since the chest was deployed, read in block chunks so public RPC limits are respected. */
export async function chestEvents(vesselId: bigint, fromBlock: bigint) {
  const head = await client.getBlockNumber();
  const out: any[] = [];
  const names = ['SignedOn', 'DayPaid', 'DayUnpaid', 'Warned', 'FlareLit', 'Released', 'Testimony', 'RepatriationRequested', 'RepatriationConfirmed', 'SignedOff', 'ReserveLocked', 'RunningFunded'];
  const evs = (chestAbi as any[]).filter((x) => x.type === 'event' && names.includes(x.name));
  const STEP = 9000n;
  for (let s = fromBlock; s <= head; s += STEP) {
    const e = s + STEP - 1n > head ? head : s + STEP - 1n;
    const logs = await client.getLogs({ address: CHEST!, events: evs as never, args: { vesselId } as never, fromBlock: s, toBlock: e } as never) as any[];
    out.push(...logs);
  }
  return out;
}
