import type { Hex, PublicClient, WalletClient } from 'viem';
import { circuitsAbi, transistorsAbi } from '../../src/chain/abis';
import { counts, encode, toHex, type Circuit } from '../../src/core/tap02';
import type { Addr } from '../../src/chain/addresses';

/** Mint exactly the transistors a circuit burns (reads fees live), then tape it out. Returns the new circuit id. */
export async function tapeOut(p: PublicClient, w: WalletClient, cpu: Addr, c: Circuit, log = console.log): Promise<{ id: bigint; hash: Hex; nl: Hex }> {
  const account = w.account!;
  const tr = await p.readContract({ address: cpu, abi: circuitsAbi, functionName: 'transistors' }) as Addr;
  const [mp, pf, fee] = await Promise.all([
    p.readContract({ address: tr, abi: transistorsAbi, functionName: 'mintPrice' }),
    p.readContract({ address: tr, abi: transistorsAbi, functionName: 'protocolFee' }),
    p.readContract({ address: cpu, abi: circuitsAbi, functionName: 'TAPEOUT_FEE' }),
  ]);
  const k = counts(c.recs);
  for (const [id, need] of [[0n, BigInt(k.nand)], [1n, BigInt(k.latch)]] as const) {
    if (need === 0n) continue;
    const have = await p.readContract({ address: tr, abi: transistorsAbi, functionName: 'balanceOf', args: [account.address, id] });
    if (have >= need) continue;
    const amt = need - have;
    const h = await w.writeContract({ account, chain: w.chain, address: tr, abi: transistorsAbi, functionName: 'mint', args: [id, amt], value: amt * mp + pf });
    await p.waitForTransactionReceipt({ hash: h });
    log(`  minted ${amt} ${id === 0n ? 'NAND' : 'LATCH'} transistors (${h})`);
  }
  const nl = toHex(encode(c.recs));
  const hash = await w.writeContract({ account, chain: w.chain, address: cpu, abi: circuitsAbi, functionName: 'tapeout', args: [nl, c.nIn, c.nOut], value: fee });
  const rc = await p.waitForTransactionReceipt({ hash });
  if (rc.status !== 'success') throw new Error('tapeout failed');
  const id = await p.readContract({ address: cpu, abi: circuitsAbi, functionName: 'nextId' });
  const onchain = await p.readContract({ address: cpu, abi: circuitsAbi, functionName: 'netlist', args: [id] });
  if (onchain.toLowerCase() !== nl.toLowerCase()) throw new Error('netlist read-back mismatch');
  log(`  taped out circuit #${id} on ${cpu} (${hash}), netlist read back byte for byte`);
  return { id, hash, nl };
}
