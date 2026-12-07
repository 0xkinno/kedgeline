import { createPublicClient, fallback, http, defineChain, parseEventLogs, type PublicClient } from 'viem';
import chestAbiJson from '@root/chain/chest.abi.json';
import { circuitsAbi, hubAbi, erc20Abi } from '@root/chain/abis';
import { XLAYER, useFork, CHEST, DEP, G } from './data';

export const chestAbi = chestAbiJson as any;
export { circuitsAbi, hubAbi, erc20Abi };
export const xlayer = defineChain({
  id: 196, name: 'X Layer', nativeCurrency: { name: 'OKB', symbol: 'OKB', decimals: 18 },
  rpcUrls: { default: { http: useFork ? ['http://127.0.0.1:8545'] : [...XLAYER.rpcs] } },
  blockExplorers: { default: { name: 'OKLink', url: XLAYER.explorer } },
});
// the first endpoint must serve wide eth_getLogs ranges; the public node caps them at 100 blocks, so it comes second
const urls = useFork ? ['http://127.0.0.1:8545'] : ['https://xlayer.drpc.org', 'https://rpc.xlayer.tech', 'https://xlayerrpc.okx.com'];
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

/** Chest events for one vessel. Public X Layer endpoints cap eth_getLogs at 100 blocks, so history is rebuilt from two sources:
 *  the receipts of every transaction recorded for the deployment (complete for the recorded voyages), and a scan of the newest
 *  blocks in 99-block windows (for anything done since). */
export async function chestEvents(vesselId: bigint, fromBlock: bigint) {
  const names = ['SignedOn', 'DayPaid', 'DayUnpaid', 'Warned', 'FlareLit', 'Released', 'Testimony', 'RepatriationRequested', 'RepatriationConfirmed', 'SignedOff', 'ReserveLocked', 'RunningFunded'];
  const evs = (chestAbi as any[]).filter((x) => x.type === 'event' && names.includes(x.name));
  const seen = new Map<string, any>();
  const keep = (logs: any[]) => { for (const l of logs) { if (l.args?.vesselId !== undefined && BigInt(l.args.vesselId) !== vesselId) continue; seen.set(`${l.transactionHash}:${l.logIndex}`, l); } };
  // 1. recorded transactions
  const recorded = Array.from(new Set((JSON.stringify([DEP?.vessels ?? [], G.voyage ?? null]).match(/0x[0-9a-fA-F]{64}/g) ?? []))) as `0x${string}`[];
  const addr = String(CHEST).toLowerCase();
  for (let i = 0; i < recorded.length; i += 8) {
    await Promise.all(recorded.slice(i, i + 8).map(async (h) => {
      try {
        const rc = await client.getTransactionReceipt({ hash: h });
        const logs = rc.logs.filter((l) => l.address.toLowerCase() === addr);
        keep(parseEventLogs({ abi: evs as never, logs, strict: false } as never) as any[]);
      } catch { /* not a transaction of this chain */ }
    }));
  }
  // 2. the newest blocks, in windows the endpoints accept
  const head = await client.getBlockNumber();
  const WINDOW = 99n, MAX = 150;
  const starts: bigint[] = [];
  for (let e = head, n = 0; n < MAX && e >= fromBlock; e -= WINDOW + 1n, n++) starts.push(e);
  for (let i = 0; i < starts.length; i += 15) {
    await Promise.all(starts.slice(i, i + 15).map(async (e) => {
      const f = e - WINDOW < fromBlock ? fromBlock : e - WINDOW;
      try { keep(await client.getLogs({ address: CHEST!, events: evs as never, args: { vesselId } as never, fromBlock: f, toBlock: e } as never) as any[]); } catch { /* window skipped */ }
    }));
  }
  return [...seen.values()].sort((x, y) => (x.blockNumber === y.blockNumber ? Number(x.logIndex - y.logIndex) : Number(x.blockNumber - y.blockNumber)));
}
