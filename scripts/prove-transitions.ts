// Replay all 32,768 (state, input) pairs of the Flare chip through the chain's own step() via Multicall3 and compare with the model.
// `--fork` reads the local fork, `--live` reads X Layer mainnet (read-only, no spend). Writes data/proof-transitions-<mode>.json.
import { writeFileSync, mkdirSync } from 'node:fs';
import { createPublicClient, http, encodeFunctionData, decodeFunctionResult, keccak256, type Hex, type PublicClient } from 'viem';
import { xlayer } from './lib/chain';
import { loadKeys } from './lib/env';
import { XLAYER, type Addr } from '../src/chain/addresses';
import { circuitsAbi, multicallAbi } from '../src/chain/abis';
import { flareModel } from '../src/chips/flare';
import { readFileSync } from 'node:fs';

const arg = (n: string, d?: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1] ?? d;
const mode = process.argv.includes('--live') ? 'live' : 'fork';
const rpcs = (mode === 'live' ? (arg('rpc') ? [arg('rpc')!] : [...XLAYER.rpcs]) : [process.env.FORK_URL ?? 'http://127.0.0.1:8545']);
const batch = Number(arg('batch', mode === 'live' ? '16' : '40'));
const conc = Number(arg('concurrency', mode === 'live' ? '6' : '4'));
const dep = JSON.parse(readFileSync(`deployments/${mode === 'live' ? 'xlayer' : 'fork'}.json`, 'utf8'));
const cpu = dep.processor as Addr; const id = BigInt(dep.circuits.flare.id);
void loadKeys;
const clients: PublicClient[] = rpcs.map((u) => createPublicClient({ chain: xlayer, transport: http(u, { timeout: 20_000, retryCount: 1 }) }) as PublicClient);
const pairs: Array<[number, number]> = [];
for (let s = 0; s < 128; s++) for (let i = 0; i < 256; i++) pairs.push([s, i]);

const chunks: Array<Array<[number, number]>> = [];
for (let k = 0; k < pairs.length; k += batch) chunks.push(pairs.slice(k, k + batch));
let matched = 0, done = 0; const mismatches: any[] = []; const blocks = new Set<string>(); const failures: any[] = [];
const t0 = Date.now();
const hex2 = (n: number) => ('0x' + n.toString(16).padStart(2, '0')) as Hex;

async function runChunk(ci: number) {
  const chunk = chunks[ci];
  const calls = chunk.map(([s, i]) => ({ target: cpu, allowFailure: true, callData: encodeFunctionData({ abi: circuitsAbi, functionName: 'step', args: [id, hex2(s), hex2(i)] }) }));
  for (let attempt = 0; attempt < 8; attempt++) {
    const c = clients[(ci + attempt) % clients.length];
    try {
      const blockNumber = await c.getBlockNumber();
      const res = (await c.readContract({ address: XLAYER.multicall3, abi: multicallAbi, functionName: 'aggregate3', args: [calls], blockNumber })) as Array<{ success: boolean; returnData: Hex }>;
      blocks.add(String(blockNumber));
      res.forEach((r, k) => {
        const [s, i] = chunk[k];
        const m = flareModel(s, i);
        if (!r.success) { mismatches.push({ state: s, input: i, error: 'call failed' }); return; }
        const [ns, out] = decodeFunctionResult({ abi: circuitsAbi, functionName: 'step', data: r.returnData }) as [Hex, Hex];
        const gotS = parseInt(ns.slice(2, 4) || '0', 16), gotO = parseInt(out.slice(2, 4) || '0', 16);
        if (gotS === m.state && gotO === m.out) matched++; else mismatches.push({ state: s, input: i, chain: { state: gotS, out: gotO }, model: m });
      });
      return;
    } catch (e) {
      if (attempt < 2) process.stderr.write(`\nchunk ${ci} attempt ${attempt}: ${String((e as Error).message).slice(0, 120)}\n`);
      if (attempt === 7) { failures.push({ chunk: ci, error: String((e as Error).message).slice(0, 160) }); chunk.forEach(([s, i]) => mismatches.push({ state: s, input: i, error: 'rpc' })); }
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }
}
let next = 0;
await Promise.all(Array.from({ length: conc }, async () => {
  while (true) {
    const ci = next++; if (ci >= chunks.length) return;
    await runChunk(ci); done++;
    if (done % 20 === 0 || done === chunks.length) process.stdout.write(`\r${done}/${chunks.length} chunks, ${matched} matched, ${mismatches.length} mismatches`);
  }
}));
console.log();
// netlist hash at the end, to show the chip did not change while the proof ran
const netlist = (await clients[0].readContract({ address: cpu, abi: circuitsAbi, functionName: 'netlist', args: [id] })) as Hex;
const out = {
  mode, chip: 'flare', processor: cpu, circuitId: id.toString(), netlistHash: keccak256(netlist), pairs: pairs.length, matched, mismatches: mismatches.slice(0, 50), mismatchCount: mismatches.length,
  blocks: [...blocks].map(Number).sort((a, b) => a - b).filter((_, i, a) => i === 0 || i === a.length - 1), blocksUsed: blocks.size, batchSize: batch, rpcs: rpcs.length, rpcFailures: failures.length,
  startedAt: new Date(t0).toISOString(), seconds: Math.round((Date.now() - t0) / 1000),
  note: 'Each batch is one eth_call of Multicall3.aggregate3 over step(circuitId, state, inputs) at the latest block when it ran; the netlist hash is re-read at the end.',
};
mkdirSync('data', { recursive: true });
writeFileSync(`data/proof-transitions-${mode}.json`, JSON.stringify(out, null, 2) + '\n');
console.log(`${matched}/${pairs.length} transitions match the chain's step() (${out.seconds}s, ${blocks.size} blocks)`);
if (matched !== pairs.length) process.exit(1);
