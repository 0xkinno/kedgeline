// Shared by /api/status, /api/stats and /api/verify. Self-contained on purpose: it reads the generated record from disk
// so the function bundle has no relative imports to resolve.
import { createPublicClient, http, parseAbi, keccak256, type PublicClient } from 'viem';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const RPCS = ['https://rpc.xlayer.tech', 'https://xlayer.drpc.org', 'https://196.rpc.thirdweb.com'];
export const PROCESSOR = '0xAa13ae45b0B2D52f210Ad7Ef12997113a0ebAF21' as const;
export const USDT0 = '0x779Ded0c9e1022225f8E0630b35a9b54bE713736' as const;
export const OPENER = '0x536adD8F30f03b69f6fbF29d425A816A0dC50106' as const;
export const G: any = JSON.parse(readFileSync(join(process.cwd(), 'app/src/data/generated.json'), 'utf8'));
export const CHEST_ABI: any = JSON.parse(readFileSync(join(process.cwd(), 'src/chain/chest.abi.json'), 'utf8'));
export const dep = G.deployment as any | null;
export const circuitsAbi = parseAbi([
  'function netlist(uint256 id) view returns (bytes)',
  'function step(uint256 id, bytes state, bytes inputs) view returns (bytes newState, bytes outputs)',
]);
export const erc20Abi = parseAbi(['function balanceOf(address) view returns (uint256)']);
export const openerAbi = parseAbi(['function isOpened(address circuits, uint256 tokenId) view returns (bool)']);
export const clients = (): { url: string; c: PublicClient }[] => RPCS.slice(0, 2).map((u) => ({ url: u, c: createPublicClient({ transport: http(u, { timeout: 9000, retryCount: 1 }) }) as PublicClient }));
export const read = (c: PublicClient, fn: string, args: unknown[] = []) => c.readContract({ address: dep.chest.address, abi: CHEST_ABI, functionName: fn, args } as never) as Promise<any>;
const sj = (_: string, v: unknown) => (typeof v === 'bigint' ? v.toString() : v);
export const json = (res: any, body: unknown, code = 200) => { res.statusCode = code; res.setHeader('content-type', 'application/json'); res.setHeader('cache-control', 'public, s-maxage=20, stale-while-revalidate=60'); res.end(JSON.stringify(body, sj, 2)); };

export interface Check { id: string; ok: boolean; detail: string }
/** The same measurements the browser proof page makes. Every entry is read from chain during this request. */
export async function measure(): Promise<{ at: string; network: string; checks: Check[]; blocks: Record<string, string> }> {
  const checks: Check[] = []; const blocks: Record<string, string> = {};
  if (!dep) return { at: new Date().toISOString(), network: 'none', checks: [{ id: 'deployment', ok: false, detail: 'No mainnet deployment is recorded yet.' }], blocks };
  const cl = clients();
  const heads = await Promise.allSettled(cl.map((x) => x.c.getBlockNumber()));
  heads.forEach((h, i) => { blocks[cl[i].url] = h.status === 'fulfilled' ? String(h.value) : 'unreachable'; });
  const reachable = cl.filter((_, i) => heads[i].status === 'fulfilled');
  checks.push({ id: 'rpc', ok: reachable.length >= 2, detail: `${reachable.length} of ${cl.length} RPCs answered` });
  const c0 = (reachable[0] ?? cl[0]).c;
  const ids = (dep.vessels as any[]).map((v) => BigInt(v.id));
  if (reachable.length >= 2) {
    // read the two RPCs at one shared block so the comparison is fair
    const bn = (await Promise.all(reachable.map((x) => x.c.getBlockNumber()))).reduce((a, b) => (a < b ? a : b)) - 2n;
    const snaps = await Promise.all(reachable.map(async (x) => JSON.stringify(await Promise.all(ids.map((id) => x.c.readContract({ address: dep.chest.address, abi: CHEST_ABI, functionName: 'vessel', args: [id], blockNumber: bn } as never))), sj)));
    checks.push({ id: 'two-rpc-agreement', ok: snaps.every((s) => s === snaps[0]), detail: `${ids.length} vessels compared at block ${bn}` });
  }
  const pins = await read(c0, 'pins');
  const nl = (await c0.readContract({ address: pins.flareCpu, abi: circuitsAbi, functionName: 'netlist', args: [pins.flareId] })) as `0x${string}`;
  const hash = keccak256(nl);
  checks.push({ id: 'flare-netlist-hash', ok: hash === pins.flareHash && hash === G.netlists.flare.hash, detail: `${hash} on chain, pinned in chest, and compiled from source` });
  const cs = parseInt(pins.canary.slice(2, 4), 16), ci = parseInt(pins.canary.slice(4, 6), 16), cns = parseInt(pins.canary.slice(6, 8), 16), co = parseInt(pins.canary.slice(8, 10), 16);
  const hex = (n: number) => ('0x' + n.toString(16).padStart(2, '0')) as `0x${string}`;
  const [ns, out] = (await c0.readContract({ address: pins.flareCpu, abi: circuitsAbi, functionName: 'step', args: [pins.flareId, hex(cs), hex(ci)] })) as [`0x${string}`, `0x${string}`];
  checks.push({ id: 'canary-beat', ok: parseInt(ns.slice(2, 4), 16) === cns && parseInt(out.slice(2, 4), 16) === co, detail: `state ${hex(cs)} input ${hex(ci)} gives state ${ns.slice(0, 4)} outputs ${out.slice(0, 4)}` });
  const opened = await c0.readContract({ address: OPENER, abi: openerAbi, functionName: 'isOpened', args: [pins.harbourCircuits, pins.harbourId] });
  checks.push({ id: 'harbour-container', ok: !!opened, detail: 'harbour circuit container is opened' });
  const bal = (await c0.readContract({ address: USDT0, abi: erc20Abi, functionName: 'balanceOf', args: [dep.chest.address] })) as bigint;
  const vs = await Promise.all(ids.map((id) => read(c0, 'vessel', [id])));
  const owed = (await read(c0, 'totalOwed')) as bigint;
  const need = vs.reduce((s: bigint, v: any) => s + v.reserveLocked + v.reserveFree + v.running, 0n) + owed;
  checks.push({ id: 'chest-solvent', ok: bal >= need, detail: `balance ${bal} base units, held ${need}` });
  return { at: new Date().toISOString(), network: 'X Layer mainnet', checks, blocks };
}
export async function stats() {
  const facts = G.facts;
  if (!dep) return { at: new Date().toISOString(), deployed: false, facts };
  const c0 = clients()[0].c;
  const n = Number(await read(c0, 'vesselCount'));
  const vs = await Promise.all(Array.from({ length: n }, (_, i) => read(c0, 'vessel', [BigInt(i + 1)])));
  const bal = (await c0.readContract({ address: USDT0, abi: erc20Abi, functionName: 'balanceOf', args: [dep.chest.address] })) as bigint;
  return {
    at: new Date().toISOString(), deployed: true, chest: dep.chest.address,
    vessels: n, lit: vs.filter((v: any) => v.abandoned).length, daysSettled: vs.reduce((s: number, v: any) => s + Number(v.logCount), 0),
    reserveLocked: vs.reduce((s: bigint, v: any) => s + v.reserveLocked, 0n), chestUsdt0: bal,
    noticesSent: await read(c0, 'noticesSent'), noticesFailed: await read(c0, 'noticesFailed'), facts,
  };
}
