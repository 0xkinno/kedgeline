// Writes the production build of the app into a DeWEB site container on X Layer, reads every file back byte for byte,
// and binds the tape:// name. `--live` spends OKB (needs KEDGELINE_GO=yes); the default runs on the local fork.
//   npx tsx scripts/deweb-publish.ts [--live] [--host=<circuit id>] [--dry]
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { bytesToHex, formatEther, parseAbi, type Hex } from 'viem';
import { context, type Mode } from './lib/env';
import { write } from './lib/chest';
import { XLAYER, type Addr } from '../src/chain/addresses';

const args = process.argv.slice(2);
const arg = (n: string, d?: string) => args.find((a) => a.startsWith(`--${n}=`))?.split('=')[1] ?? d;
const mode: Mode = args.includes('--live') ? 'live' : 'fork';
const dry = args.includes('--dry');
const SITES: Addr = '0xd6EFb7adCc9c83dC4924Ad56f6a8E4e969b9ADB6';
const BINDING: Addr = '0x68809Fd2fb343aA57D0aeB7f33Defe477c9666f9';
const CHUNK = 24_000;
const sitesAbi = parseAbi([
  'function putFile(address container, string path, string contentType, bytes32 sha256Hash, bytes data)',
  'function appendChunk(address container, string path, uint256 expectIndex, bytes data)',
  'function fileInfo(address container, string path) view returns (uint32 size, string contentType, bytes32 sha256Hash, uint40 updatedAt, uint256 chunkCount)',
  'function readRange(address container, string path, uint256 offset, uint256 len) view returns (bytes)',
]);
const bindingAbi = parseAbi(['function monthlyFee() view returns (uint256)', 'function bind(string name, address container, uint256 months) payable', 'function isLive(string name, address container) view returns (bool)']);
const openerAbi = parseAbi(['function FEE() view returns (uint256)', 'function open(address processor, uint256 id) payable returns (address)', 'function accountOf(address processor, uint256 id) view returns (address)', 'function isOpened(address processor, uint256 id) view returns (bool)']);
const factoryAbi = parseAbi(['function cpuCount() view returns (uint256)', 'function cpuAt(uint256) view returns (address)']);
const ownerAbi = parseAbi(['function ownerOf(uint256) view returns (address)']);
const TYPES: Record<string, string> = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', json: 'application/json', woff2: 'font/woff2', woff: 'font/woff', ico: 'image/x-icon', txt: 'text/plain; charset=utf-8' };

function siteFiles(dir: string) {
  const out: Array<{ path: string; data: Buffer; type: string }> = [];
  const walk = (rel: string): void => {
    for (const e of readdirSync(join(dir, rel), { withFileTypes: true })) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walk(r);
      else out.push({ path: r, data: readFileSync(join(dir, r)), type: TYPES[e.name.split('.').pop()!.toLowerCase()] ?? 'application/octet-stream' });
    }
  };
  walk('');
  // the page goes in last, so nobody gets an index whose scripts are not written yet
  return out.sort((a, b) => Number(a.type.startsWith('text/html')) - Number(b.type.startsWith('text/html')) || a.path.localeCompare(b.path));
}

const dist = existsSync('app/dist-site') ? 'app/dist-site' : 'app/dist';
const files = siteFiles(dist);
const chunkTotal = files.reduce((n, f) => n + Math.max(1, Math.ceil(f.data.length / CHUNK)), 0);
const bytes = files.reduce((n, f) => n + f.data.length, 0);
const ctx = await context(mode);
const cpu = XLAYER.hubProcessor212 as Addr;
const depFile = mode === 'live' ? 'deployments/xlayer.json' : 'deployments/fork.json';
const dep = JSON.parse(readFileSync(depFile, 'utf8'));
const host = BigInt(arg('host', '14')!);
const owner = ctx.owner.account!.address;
const holder = (await ctx.p.readContract({ address: cpu, abi: ownerAbi, functionName: 'ownerOf', args: [host] })) as Addr;
if (holder.toLowerCase() !== owner.toLowerCase()) throw new Error(`circuit #${host} is held by ${holder}, not the deployer`);
const container = (await ctx.p.readContract({ address: XLAYER.opener, abi: openerAbi, functionName: 'accountOf', args: [cpu, host] })) as Addr;
const opened = (await ctx.p.readContract({ address: XLAYER.opener, abi: openerAbi, functionName: 'isOpened', args: [cpu, host] })) as boolean;
const openFee = (await ctx.p.readContract({ address: XLAYER.opener, abi: openerAbi, functionName: 'FEE' })) as bigint;
const monthly = (await ctx.p.readContract({ address: BINDING, abi: bindingAbi, functionName: 'monthlyFee' })) as bigint;
const count = (await ctx.p.readContract({ address: XLAYER.factory, abi: factoryAbi, functionName: 'cpuCount' })) as bigint;
let proc = -1n;
const guess = (await ctx.p.readContract({ address: XLAYER.factory, abi: factoryAbi, functionName: 'cpuAt', args: [212n] }).catch(() => '0x')) as string;
if (guess.toLowerCase() === cpu.toLowerCase()) proc = 212n;
for (let i = count - 1n; proc < 0n && i >= 0n && i >= count - 400n; i--) { // (fallback scan)
  const at = (await ctx.p.readContract({ address: XLAYER.factory, abi: factoryAbi, functionName: 'cpuAt', args: [i] })) as Addr;
  if (at.toLowerCase() === cpu.toLowerCase()) { proc = i; break; }
}
for (let i = count - 1n; proc < 0n && i >= 0n && i >= count - 0n; i--) {
  const at = (await ctx.p.readContract({ address: XLAYER.factory, abi: factoryAbi, functionName: 'cpuAt', args: [i] })) as Addr;
  if (at.toLowerCase() === cpu.toLowerCase()) { proc = i; break; }
}
if (proc < 0n) throw new Error('processor number not found');
const name = `${host}.2.${proc}.tape`;
console.log(`DeWEB plan (${mode}): ${files.length} files, ${bytes} bytes, ${chunkTotal} chunks from ${dist}`);
console.log(`  container of circuit #${host}: ${container} (${opened ? 'already open' : `open fee ${formatEther(openFee)} OKB`})`);
console.log(`  bind ${name} for 1 month: ${formatEther(monthly)} OKB`);
if (dry) process.exit(0);

const log: Array<Record<string, string>> = [];
const bal0 = await ctx.p.getBalance({ address: owner });
if (!opened) { const r = await write(ctx, ctx.owner, { address: XLAYER.opener, abi: openerAbi, functionName: 'open', args: [cpu, host], value: openFee }); console.log(`  opened container ${r.hash}`); }
// Public RPC nodes can lag a block behind a transaction that just landed, which shows up as a stale nonce or a failed gas estimate. Retry after a pause.
const wr = async (a: Parameters<typeof write>[2]) => { for (let i = 0; ; i++) { try { return await write(ctx, ctx.owner, a); } catch (e) { if (i >= 8) throw e; await new Promise((r) => setTimeout(r, 2500)); } } };
for (const f of files) {
  const hash = ('0x' + createHash('sha256').update(f.data).digest('hex')) as Hex;
  const have = await ctx.p.readContract({ address: SITES, abi: sitesAbi, functionName: 'fileInfo', args: [container, f.path] }).catch(() => null) as readonly [number, string, Hex, number, bigint] | null;
  const chunks = Math.max(1, Math.ceil(f.data.length / CHUNK));
  if (!(have && have[0] === f.data.length && have[2] === hash)) {
    for (let c = 0; c < chunks; c++) {
      const part = bytesToHex(f.data.subarray(c * CHUNK, (c + 1) * CHUNK)) as Hex;
      const r = c === 0
        ? await wr({ address: SITES, abi: sitesAbi, functionName: 'putFile', args: [container, f.path, f.type, hash, part] })
        : await wr({ address: SITES, abi: sitesAbi, functionName: 'appendChunk', args: [container, f.path, BigInt(c), part] });
      log.push({ file: f.path, chunk: `${c + 1}/${chunks}`, tx: r.hash });
    }
  }
  // A node can lag a block behind the write that just landed, so the read-back is retried before it counts as a failure.
  const readAll = async () => { let back = '0x'; for (let off = 0; off < f.data.length; off += 64_000) back += ((await ctx.p.readContract({ address: SITES, abi: sitesAbi, functionName: 'readRange', args: [container, f.path, BigInt(off), BigInt(Math.min(64_000, f.data.length - off))] })) as Hex).slice(2); return back.toLowerCase(); };
  let ok = false;
  for (let i = 0; i < 10 && !ok; i++) {
    if (i) await new Promise((r) => setTimeout(r, 2000));
    try {
      const info = (await ctx.p.readContract({ address: SITES, abi: sitesAbi, functionName: 'fileInfo', args: [container, f.path] })) as readonly [number, string, Hex, number, bigint];
      ok = info[0] === f.data.length && info[2] === hash && (await readAll()) === bytesToHex(f.data);
    } catch { ok = false; }
  }
  if (!ok) throw new Error(`${f.path}: read-back differs`);
  console.log(`  ${f.path} ${f.data.length} bytes, read back identical`);
}
const live0 = await ctx.p.readContract({ address: BINDING, abi: bindingAbi, functionName: 'isLive', args: [name, container] });
let bindTx = '';
if (!live0) { const r = await write(ctx, ctx.owner, { address: BINDING, abi: bindingAbi, functionName: 'bind', args: [name, container, 1n], value: monthly }); bindTx = r.hash; }
let live = false;
for (let i = 0; i < 8 && !live; i++) { if (i) await new Promise((r) => setTimeout(r, 2500)); live = (await ctx.p.readContract({ address: BINDING, abi: bindingAbi, functionName: 'isLive', args: [name, container] })) as boolean; }
const spent = bal0 - (await ctx.p.getBalance({ address: owner }));
const site = { name, gateway: `https://${host}-2-${proc}.tapekit.org/`, host: host.toString(), container, files: files.length, bytes, chunks: chunkTotal, live, bindTx, spentOkb: formatEther(spent), publishedAt: new Date().toISOString(), tree: files.map((f) => ({ path: f.path, bytes: f.data.length, sha256: createHash('sha256').update(f.data).digest('hex') })) };
dep.site = site; writeFileSync(depFile, JSON.stringify(dep, (_, v) => (typeof v === 'bigint' ? v.toString() : v), 2) + '\n');
console.log(`site ${name} live: ${live}; spent ${formatEther(spent)} OKB; gateway ${site.gateway}`);
