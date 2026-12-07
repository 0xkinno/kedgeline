import { encodeAbiParameters, parseAbiParameters, keccak256, toHex, type Hex, type WalletClient } from 'viem';
import { XLAYER, type Addr } from '../../src/chain/addresses';
import { circuitsAbi } from '../../src/chain/abis';
import chestAbiJson from '../../src/chain/chest.abi.json';
import type { Ctx } from './env';

export const chestAbi = chestAbiJson as never;
export { TERMS_TEXT, TERMS_HASH, articlesTypes, testimonyTypes, repatTypes, repatConfirmTypes, signOffTypes, domain } from '../../src/chain/eip712';
import { TERMS_HASH } from '../../src/chain/eip712';

export const berthData = (vesselId: bigint, monthly: bigint, fare: bigint, termDays: number) =>
  encodeAbiParameters(parseAbiParameters('uint256, uint128, uint128, uint32, bytes32'), [vesselId, monthly, fare, termDays, TERMS_HASH]);

export async function write(ctx: Ctx, w: WalletClient, args: { address: Addr; abi: unknown; functionName: string; args?: unknown[]; value?: bigint; gas?: bigint }): Promise<{ hash: Hex; status: string; gasUsed: bigint; block: bigint }> {
  // A public node can answer with the nonce from before the previous transaction landed; wait and send again.
  let hash: Hex | undefined;
  for (let i = 0; !hash; i++) {
    try { hash = await w.writeContract({ account: w.account!, chain: w.chain, ...(args as object) } as never); }
    catch (e) { if (i >= 6 || !/nonce/i.test(String((e as Error).message))) throw e; await new Promise((r) => setTimeout(r, 2500)); }
  }
  const rc = await ctx.p.waitForTransactionReceipt({ hash });
  await new Promise((r) => setTimeout(r, ctx.mode === 'live' ? 2500 : 0));
  return { hash, status: rc.status, gasUsed: rc.gasUsed, block: rc.blockNumber };
}

/** Send a transaction that is expected to revert; returns the hash and decoded reason. On a fork or live node a reverted tx is still mined if sent with explicit gas. */
export async function writeExpectRevert(ctx: Ctx, w: WalletClient, args: { address: Addr; abi: unknown; functionName: string; args?: unknown[]; value?: bigint }, gas = 600_000n) {
  let reason = 'reverted';
  try { await ctx.p.simulateContract({ account: w.account!, ...(args as object) } as never); reason = 'NOT REVERTED IN SIMULATION'; }
  catch (e) { const err = e as { cause?: { data?: { errorName?: string; args?: unknown[] } }; shortMessage?: string }; const d = err.cause?.data; reason = d?.errorName ? `${d.errorName}(${(d.args ?? []).map(String).join(', ')})` : (err.shortMessage ?? 'reverted'); }
  const hash = await w.writeContract({ account: w.account!, chain: w.chain, gas, ...(args as object) } as never);
  const rc = await ctx.p.waitForTransactionReceipt({ hash });
  return { hash, status: rc.status, reason, block: rc.blockNumber, gasUsed: rc.gasUsed };
}

export { circuitsAbi, XLAYER };
