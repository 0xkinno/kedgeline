import { parseAbiItem, type Address } from 'viem';
import { pub } from './chain';
import { XLAYER } from '../../src/chain/addresses';
import { erc20Abi } from '../../src/chain/abis';

/** Find an address holding at least `min` USD₮0 on the upstream chain (for fork rehearsals only). */
export async function findUsdtHolder(min: bigint, upstream = 'https://rpc.xlayer.tech'): Promise<Address> {
  const p = pub(upstream);
  const head = await p.getBlockNumber();
  const ev = parseAbiItem('event Transfer(address indexed from, address indexed to, uint256 value)');
  const seen = new Set<string>();
  for (let hi = head; hi > head - 4000n; hi -= 90n) {
    const logs = await p.getLogs({ address: XLAYER.usdt0, event: ev, fromBlock: hi - 89n, toBlock: hi }).catch(() => []);
    for (const l of logs) for (const a of [l.args.to, l.args.from]) if (a && !seen.has(a)) {
      seen.add(a);
      const b = await p.readContract({ address: XLAYER.usdt0, abi: erc20Abi, functionName: 'balanceOf', args: [a] });
      if (b >= min) { const code = await p.getCode({ address: a }); if (!code) return a; }
    }
  }
  throw new Error('no USD₮0 holder found');
}
