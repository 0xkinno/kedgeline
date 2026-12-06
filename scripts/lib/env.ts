import { readFileSync, existsSync } from 'node:fs';
import { createWalletClient, http, parseEther, type Hex, type WalletClient, type PublicClient } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { pub as mkPub, test as mkTest, xlayer } from './chain';
import { findUsdtHolder } from './usdt';
import { impersonate } from './chain';
import { XLAYER, type Addr } from '../../src/chain/addresses';
import { erc20Abi } from '../../src/chain/abis';

export type Mode = 'fork' | 'live';
export interface Ctx {
  mode: Mode; rpc: string; p: PublicClient;
  owner: WalletClient; crewA: WalletClient; crewB: WalletClient; keeper: WalletClient;
  keys: Record<'DEPLOYER' | 'CREW_A' | 'CREW_B' | 'KEEPER', { address: Addr; privateKey: Hex }>;
  log: (...a: unknown[]) => void;
}

export function loadKeys() {
  const f = process.env.KEDGELINE_KEYS ?? '.keys/wallets.json';
  if (!existsSync(f)) throw new Error('missing .keys/wallets.json: run `npx tsx scripts/make-wallets.ts`');
  return JSON.parse(readFileSync(f, 'utf8')) as Ctx['keys'];
}

export async function context(mode: Mode, rpcOverride?: string): Promise<Ctx> {
  const keys = loadKeys();
  const rpc = rpcOverride ?? (mode === 'fork' ? (process.env.FORK_URL ?? 'http://127.0.0.1:8545') : (process.env.XLAYER_RPC ?? XLAYER.rpcs[0]));
  const w = (k: Hex) => createWalletClient({ account: privateKeyToAccount(k), chain: xlayer, transport: http(rpc) });
  const ctx: Ctx = {
    mode, rpc, p: mkPub(rpc) as PublicClient,
    owner: w(keys.DEPLOYER.privateKey), crewA: w(keys.CREW_A.privateKey), crewB: w(keys.CREW_B.privateKey), keeper: w(keys.KEEPER.privateKey),
    keys, log: (...a) => console.log(...a),
  };
  if (mode === 'live') {
    if (process.env.KEDGELINE_GO !== 'yes') throw new Error('live mode spends OKB and USD₮0: it needs KEDGELINE_GO=yes, set only after the owner has approved the plan');
    if ((await ctx.p.getChainId()) !== 196) throw new Error('not X Layer');
  }
  return ctx;
}

/** Fork only: give the wallets gas and USD₮0 from a real holder. */
export async function fundOnFork(ctx: Ctx, usdt = 40_000_000n) {
  if (ctx.mode !== 'fork') throw new Error('fork only');
  const t = mkTest(ctx.rpc);
  for (const [k, v] of [['DEPLOYER', '5'], ['CREW_A', '1'], ['CREW_B', '1'], ['KEEPER', '1']] as const) await t.setBalance({ address: ctx.keys[k].address, value: parseEther(v) });
  const whale = await findUsdtHolder(usdt + 1_000_000n);
  await t.setBalance({ address: whale, value: parseEther('1') });
  const wh = await impersonate(whale, ctx.rpc);
  const h = await wh.writeContract({ address: XLAYER.usdt0, abi: erc20Abi, functionName: 'transfer', args: [ctx.keys.DEPLOYER.address, usdt] });
  await ctx.p.waitForTransactionReceipt({ hash: h });
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const jsonSafe = (_: string, v: unknown) => (typeof v === 'bigint' ? v.toString() : v);
