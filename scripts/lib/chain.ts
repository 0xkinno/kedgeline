import { createPublicClient, createTestClient, createWalletClient, http, defineChain, type Hex } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { XLAYER } from '../../src/chain/addresses';

export const xlayer = defineChain({
  id: 196, name: 'X Layer', nativeCurrency: { name: 'OKB', symbol: 'OKB', decimals: 18 },
  rpcUrls: { default: { http: [...XLAYER.rpcs] } },
  contracts: { multicall3: { address: XLAYER.multicall3 } },
});
export const FORK_URL = process.env.FORK_URL ?? 'http://127.0.0.1:8545';
export const pub = (url = FORK_URL) => createPublicClient({ chain: xlayer, transport: http(url) });
export const test = (url = FORK_URL) => createTestClient({ chain: xlayer, mode: 'anvil', transport: http(url) });
export const walletFor = (key: Hex, url = FORK_URL) => createWalletClient({ account: privateKeyToAccount(key), chain: xlayer, transport: http(url) });
/** Impersonating wallet for fork rehearsals: any address, no key. */
export const impersonate = async (addr: `0x${string}`, url = FORK_URL) => {
  await test(url).impersonateAccount({ address: addr });
  return createWalletClient({ account: addr, chain: xlayer, transport: http(url) });
};
