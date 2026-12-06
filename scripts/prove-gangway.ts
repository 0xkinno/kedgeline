// All 64 Gangway inputs through the chain's eval(), compared with the model. `--fork` or `--live` (read-only).
import { writeFileSync, readFileSync } from 'node:fs';
import { createPublicClient, http, keccak256, type Hex } from 'viem';
import { xlayer } from './lib/chain';
import { XLAYER, type Addr } from '../src/chain/addresses';
import { circuitsAbi } from '../src/chain/abis';
import { gangwayModel } from '../src/chips/gangway';

const mode = process.argv.includes('--live') ? 'live' : 'fork';
const rpc = mode === 'live' ? XLAYER.rpcs[0] : (process.env.FORK_URL ?? 'http://127.0.0.1:8545');
const dep = JSON.parse(readFileSync(`deployments/${mode === 'live' ? 'xlayer' : 'fork'}.json`, 'utf8'));
const p = createPublicClient({ chain: xlayer, transport: http(rpc) });
const cpu = dep.processor as Addr; const id = BigInt(dep.circuits.gangway.id);
let matched = 0; const mismatches: unknown[] = [];
const block = await p.getBlockNumber();
const res = await p.multicall({ allowFailure: true, blockNumber: block, contracts: Array.from({ length: 64 }, (_, i) => ({ address: cpu, abi: circuitsAbi, functionName: 'eval', args: [id, ('0x' + i.toString(16).padStart(2, '0')) as Hex] })) });
res.forEach((r, i) => { const got = r.status === 'success' ? parseInt((r.result as Hex).slice(2, 4), 16) : -1; if (got === gangwayModel(i)) matched++; else mismatches.push({ input: i, chain: got, model: gangwayModel(i) }); });
const nl = (await p.readContract({ address: cpu, abi: circuitsAbi, functionName: 'netlist', args: [id] })) as Hex;
writeFileSync(`data/proof-gangway-${mode}.json`, JSON.stringify({ mode, chip: 'gangway', processor: cpu, circuitId: id.toString(), netlistHash: keccak256(nl), block: Number(block), inputs: 64, matched, mismatches }, null, 2) + '\n');
console.log(`${matched}/64 Gangway inputs match the chain's eval() at block ${block}`);
if (matched !== 64) process.exit(1);
