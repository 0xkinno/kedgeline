import { encodeAbiParameters, parseAbiParameters, keccak256, toHex, type Hex, type WalletClient } from 'viem';
import { XLAYER, type Addr } from '../../src/chain/addresses';
import { circuitsAbi } from '../../src/chain/abis';
import chestAbiJson from '../../src/chain/chest.abi.json';
import type { Ctx } from './env';

export const chestAbi = chestAbiJson as never;
export const TERMS_TEXT = 'Kedgeline articles v1: wage per month, fare home, term in ship days; four months of wages and the fare are locked before sign-on.';
export const TERMS_HASH = keccak256(toHex(TERMS_TEXT));

export const articlesTypes = {
  Articles: [
    { name: 'vesselId', type: 'uint256' }, { name: 'berthIndex', type: 'uint32' }, { name: 'crew', type: 'address' },
    { name: 'monthlyWage', type: 'uint128' }, { name: 'fare', type: 'uint128' }, { name: 'termDays', type: 'uint32' }, { name: 'termsHash', type: 'bytes32' },
  ],
} as const;
export const testimonyTypes = { Testimony: [{ name: 'vesselId', type: 'uint256' }, { name: 'kind', type: 'uint8' }, { name: 'day', type: 'uint32' }, { name: 'berthIndex', type: 'uint32' }] } as const;
export const repatTypes = { Repatriation: [{ name: 'vesselId', type: 'uint256' }, { name: 'berthIndex', type: 'uint32' }] } as const;
export const repatConfirmTypes = { RepatriationConfirm: [{ name: 'vesselId', type: 'uint256' }, { name: 'berthIndex', type: 'uint32' }] } as const;
export const signOffTypes = { SignOff: [{ name: 'vesselId', type: 'uint256' }, { name: 'berthIndex', type: 'uint32' }] } as const;
export const domain = (chest: Addr) => ({ name: 'Kedgeline', version: '1', chainId: 196, verifyingContract: chest }) as const;

export const berthData = (vesselId: bigint, monthly: bigint, fare: bigint, termDays: number) =>
  encodeAbiParameters(parseAbiParameters('uint256, uint128, uint128, uint32, bytes32'), [vesselId, monthly, fare, termDays, TERMS_HASH]);

export async function write(ctx: Ctx, w: WalletClient, args: { address: Addr; abi: unknown; functionName: string; args?: unknown[]; value?: bigint; gas?: bigint }): Promise<{ hash: Hex; status: string; gasUsed: bigint; block: bigint }> {
  const hash = await w.writeContract({ account: w.account!, chain: w.chain, ...(args as object) } as never);
  const rc = await ctx.p.waitForTransactionReceipt({ hash });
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
