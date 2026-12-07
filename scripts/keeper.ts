// Settle every vessel that has ship days due. Anyone can run this; the chest does not trust the caller.
// Env: KEEPER_PRIVATE_KEY (hex), optional XLAYER_RPC. `--dry` only prints what is due.
import { createPublicClient, createWalletClient, http, formatEther } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { readFileSync } from 'node:fs';
import { chestAbi } from './lib/chest';
import { xlayer } from './lib/chain';
import { XLAYER } from '../src/chain/addresses';

const dry = process.argv.includes('--dry');
const dep = JSON.parse(readFileSync('deployments/xlayer.json', 'utf8'));
const rpc = process.env.XLAYER_RPC ?? XLAYER.rpcs[0];
const p = createPublicClient({ chain: xlayer, transport: http(rpc) });
const chest = dep.chest.address as `0x${string}`;
const n = Number(await p.readContract({ address: chest, abi: chestAbi, functionName: 'vesselCount' } as never));
const key = process.env.KEEPER_PRIVATE_KEY as `0x${string}` | undefined;
const w = key ? createWalletClient({ account: privateKeyToAccount(key), chain: xlayer, transport: http(rpc) }) : null;
if (!dry && !w) throw new Error('KEEPER_PRIVATE_KEY is not set');
if (w) console.log('keeper balance', formatEther(await p.getBalance({ address: w.account.address })), 'OKB');
let sent = 0;
for (let id = 1; id <= n; id++) {
  const v = (await p.readContract({ address: chest, abi: chestAbi, functionName: 'vessel', args: [BigInt(id)] } as never)) as any;
  const [due] = (await p.readContract({ address: chest, abi: chestAbi, functionName: 'previewSettle', args: [BigInt(id)] } as never)) as [number, boolean, number];
  console.log(`vessel ${id} ${v.name}: ${due} day(s) due, ${v.abandoned ? 'lit' : 'counting'}`);
  // Only real-scale vessels (24-hour days). The 20-second demo vessels are advanced by judges and testers, and a keeper must not spend their running funds.
  if (dry || v.abandoned || Number(due) === 0 || Number(v.shipDay) < 86400) continue;
  const hash = await w!.writeContract({ address: chest, abi: chestAbi, functionName: 'settle', args: [BigInt(id), Math.min(Number(due), 5)] } as never);
  const rc = await p.waitForTransactionReceipt({ hash });
  console.log(`  settled in block ${rc.blockNumber}: ${hash} (${rc.status})`); sent++;
}
console.log(`${sent} settle transaction(s) sent`);
