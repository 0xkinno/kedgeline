import { parseEventLogs, keccak256, encodePacked, toHex, type Hex, type Log } from 'viem';
import { readFileSync } from 'node:fs';
import { chestAbi } from './chest';
import { test as mkTest } from './chain';
import { XLAYER, type Addr } from '../../src/chain/addresses';
import { hubAbi } from '../../src/chain/abis';
import { sleep, type Ctx } from './env';

export const loadDeployment = (ctx: Ctx) => JSON.parse(readFileSync(`deployments/${ctx.mode === 'live' ? 'xlayer' : 'fork'}.json`, 'utf8'));
export const vesselOf = (dep: any, key: string) => { const v = dep.vessels.find((x: any) => x.key === key); if (!v) throw new Error(`vessel ${key} not deployed`); return v; };

export async function chainNow(ctx: Ctx): Promise<number> { return Number((await ctx.p.getBlock()).timestamp); }

/** Wait until `target` (unix seconds) on chain time. On a fork the clock is moved; live it really waits. */
export async function waitUntil(ctx: Ctx, target: number) {
  const now = await chainNow(ctx);
  if (target <= now) return;
  if (ctx.mode === 'fork') { const t = mkTest(ctx.rpc); await t.increaseTime({ seconds: target - now + 1 }); await t.mine({ blocks: 1 }); }
  else { await sleep((target - now + 3) * 1000); }
}

export const decodeLogs = (logs: readonly Log[]) => parseEventLogs({ abi: chestAbi, logs: logs as never, strict: false }) as unknown as Array<{ eventName: string; args: Record<string, unknown> }>;

export async function vesselView(ctx: Ctx, chest: Addr, id: bigint) {
  return (await ctx.p.readContract({ address: chest, abi: chestAbi, functionName: 'vessel', args: [id] })) as any;
}
export async function berthView(ctx: Ctx, chest: Addr, id: bigint, i: number) {
  return (await ctx.p.readContract({ address: chest, abi: chestAbi, functionName: 'berth', args: [id, i] })) as any;
}

/** Re-derive the notice the chest sent, so its digest can be compared with what DeWebHub stored. */
export function noticeDigest(vesselId: bigint, berthIndex: number, ts: bigint, subject: string, body: string) {
  const ref = keccak256(encodePacked(['uint256', 'uint32', 'uint256', 'string'], [vesselId, berthIndex, ts, subject]));
  const json = `{"v":1,"kind":"message","subject":"${subject}","body":"${body}","ts":${ts}}`;
  const payload = encodePacked(['bytes4', 'string'], ['0x54530200', json]);
  return { ref, payload, digest: keccak256(encodePacked(['bytes32', 'bytes32'], [ref, keccak256(payload)])) };
}
export const endpointOf = (account: Addr): Hex => toHex((196n << 160n) | BigInt(account), { size: 32 });

export async function inbox(ctx: Ctx, account: Addr) {
  const ep = endpointOf(account);
  const n = (await ctx.p.readContract({ address: XLAYER.hub, abi: hubAbi, functionName: 'inboxCount', args: [ep] })) as bigint;
  const out = [];
  for (let i = 0n; i < n; i++) out.push({ index: Number(i), ...(await ctx.p.readContract({ address: XLAYER.hub, abi: hubAbi, functionName: 'inboxAt', args: [ep, i] }) as any) });
  return { endpoint: ep, count: Number(n), entries: out };
}
