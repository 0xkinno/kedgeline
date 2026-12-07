// Gasless crew relay. A sailor signs; this function checks the signature and the target, simulates the call and submits it from the relayer wallet.
// It never holds a sailor's key and cannot change what he signed: the chest verifies the signature itself and refuses anything that does not match.
// POST { kind: "signOn", vesselId, berthIndex, articles: {crew, monthlyWage, fare, termDays, termsHash}, sig }
// POST { kind: "testify", vesselId, reportKind, day, sigs: [{ berthIndex, sig }] }
import { createPublicClient, createWalletClient, http, recoverTypedDataAddress, isAddress, isHex, formatEther, type Hex } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { dep, CHEST_ABI, json } from './_lib.js';

const RPCS = ['https://rpc.xlayer.tech', 'https://xlayer.drpc.org'];
const chain = { id: 196, name: 'X Layer', nativeCurrency: { name: 'OKB', symbol: 'OKB', decimals: 18 }, rpcUrls: { default: { http: RPCS } } } as const;
const PER_ADDRESS = 3, GLOBAL = 30;
const articlesTypes = { Articles: [{ name: 'vesselId', type: 'uint256' }, { name: 'berthIndex', type: 'uint32' }, { name: 'crew', type: 'address' }, { name: 'monthlyWage', type: 'uint128' }, { name: 'fare', type: 'uint128' }, { name: 'termDays', type: 'uint32' }, { name: 'termsHash', type: 'bytes32' }] } as const;
const testimonyTypes = { Testimony: [{ name: 'vesselId', type: 'uint256' }, { name: 'kind', type: 'uint8' }, { name: 'day', type: 'uint32' }, { name: 'berthIndex', type: 'uint32' }] } as const;
const pub = () => createPublicClient({ chain, transport: http(RPCS[0], { timeout: 9000, retryCount: 2 }) });
const dayKey = () => new Date().toISOString().slice(0, 10);
const bad = (res: any, msg: string, code = 400) => json(res, { ok: false, error: msg }, code);

// Per-address counters. Durable when a Redis-compatible REST store is attached (KV_REST_API_URL, KV_REST_API_TOKEN); otherwise per instance.
const mem = new Map<string, number>();
async function kv(cmd: unknown[]): Promise<any> {
  const url = process.env.KV_REST_API_URL, token = process.env.KV_REST_API_TOKEN;
  if (!url || !token) return undefined;
  const r = await fetch(url, { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify(cmd) });
  return (await r.json()).result;
}
export const durable = () => !!(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
async function used(addr: string): Promise<number> { const k = `relay:${dayKey()}:${addr.toLowerCase()}`; const v = await kv(['GET', k]); return v === undefined ? mem.get(k) ?? 0 : Number(v ?? 0); }
async function bump(addr: string) { const k = `relay:${dayKey()}:${addr.toLowerCase()}`; const v = await kv(['INCR', k]); if (v === undefined) mem.set(k, (mem.get(k) ?? 0) + 1); else await kv(['EXPIRE', k, 90000]); }

/** Relays sent today, read from the chain: the relayer's transaction count now minus its count at the first block of the UTC day. */
export async function relaysToday(addr: Hex): Promise<number> {
  const c = pub();
  const head = await c.getBlock();
  const start = Math.floor(Number(head.timestamp) / 86400) * 86400;
  let lo = 1n, hi = head.number;
  for (let i = 0; i < 40 && lo < hi; i++) { const mid = (lo + hi) / 2n; const b = await c.getBlock({ blockNumber: mid }); if (Number(b.timestamp) >= start) hi = mid; else lo = mid + 1n; }
  const [now, then] = await Promise.all([c.getTransactionCount({ address: addr }), c.getTransactionCount({ address: addr, blockNumber: lo })]);
  return Math.max(0, now - then);
}
export const relayer = () => { const k = process.env.RELAYER_PRIVATE_KEY as Hex | undefined; return k ? privateKeyToAccount(k) : null; };
export async function relayerStatus() {
  const a = relayer(); if (!a) return { configured: false };
  const c = pub();
  const [bal, today] = await Promise.all([c.getBalance({ address: a.address }), relaysToday(a.address).catch(() => null)]);
  return { configured: true, address: a.address, balanceOkb: formatEther(bal), sentToday: today, globalCap: GLOBAL, perAddressCap: PER_ADDRESS, counters: durable() ? 'durable' : 'per instance' };
}

const allowedVessel = (id: bigint) => (dep?.vessels as any[] | undefined)?.find((v) => BigInt(v.id) === id && v.key !== 'drill');
const u = (x: unknown) => { try { return BigInt(x as string); } catch { return null; } };

export default async function handler(req: any, res: any) {
  if (req.method === 'OPTIONS') { res.statusCode = 204; res.end(); return; }
  if (req.method !== 'POST') return bad(res, 'POST only', 405);
  const acct = relayer();
  if (!acct) return bad(res, 'The relay is not switched on yet. Send the transaction yourself.', 503);
  let b: any = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { return bad(res, 'Body is not JSON'); } }
  if (!b || typeof b !== 'object') return bad(res, 'Body is empty');
  try {
    const vesselId = u(b.vesselId);
    if (vesselId === null || !allowedVessel(vesselId)) return bad(res, 'That vessel is not open to the relay.');
    const chest = dep.chest.address as Hex;
    const domain = { name: 'Kedgeline', version: '1', chainId: 196, verifyingContract: chest } as const;
    const c = pub();
    let fn: string, args: unknown[], signers: string[];
    if (b.kind === 'signOn') {
      const a = b.articles ?? {};
      const berthIndex = Number(b.berthIndex);
      if (!Number.isInteger(berthIndex) || berthIndex < 0 || berthIndex > 63) return bad(res, 'Bad berth index');
      if (!isAddress(a.crew) || !isHex(b.sig) || !isHex(a.termsHash, { strict: true })) return bad(res, 'Bad articles or signature');
      const art = { vesselId, berthIndex, crew: a.crew, monthlyWage: u(a.monthlyWage)!, fare: u(a.fare)!, termDays: Number(a.termDays), termsHash: a.termsHash as Hex };
      if (art.monthlyWage === null || art.fare === null) return bad(res, 'Bad wage or fare');
      const who = await recoverTypedDataAddress({ domain, types: articlesTypes, primaryType: 'Articles', message: art, signature: b.sig });
      if (who.toLowerCase() !== String(a.crew).toLowerCase()) return bad(res, 'The signature is not from the crew address named in the articles.');
      fn = 'signOn'; args = [vesselId, berthIndex, art, b.sig]; signers = [who];
    } else if (b.kind === 'testify') {
      const kind = Number(b.reportKind), day = Number(b.day); const sigs = Array.isArray(b.sigs) ? b.sigs : [];
      if (!(kind >= 1 && kind <= 4) || !Number.isInteger(day) || day < 0 || sigs.length < 1 || sigs.length > 32) return bad(res, 'Bad crew report');
      signers = [];
      for (const s of sigs) {
        const bi = Number(s.berthIndex);
        if (!Number.isInteger(bi) || !isHex(s.sig)) return bad(res, 'Bad signature entry');
        const holder = (await c.readContract({ address: chest, abi: CHEST_ABI, functionName: 'berth', args: [vesselId, bi] } as never) as any);
        const owner = await c.readContract({ address: holder.circuits, abi: [{ type: 'function', name: 'ownerOf', stateMutability: 'view', inputs: [{ type: 'uint256' }], outputs: [{ type: 'address' }] }] as const, functionName: 'ownerOf', args: [holder.tokenId] });
        const who = await recoverTypedDataAddress({ domain, types: testimonyTypes, primaryType: 'Testimony', message: { vesselId, kind, day, berthIndex: bi }, signature: s.sig });
        if (who.toLowerCase() !== owner.toLowerCase()) return bad(res, `Report ${bi} is not signed by the holder of that berth.`);
        signers.push(who);
      }
      fn = 'testify'; args = [vesselId, kind, day, sigs.map((s: any) => ({ berthIndex: Number(s.berthIndex), sig: s.sig }))];
    } else return bad(res, 'kind must be signOn or testify');

    // caps
    for (const s of signers) if ((await used(s)) >= PER_ADDRESS) return bad(res, `Daily limit of ${PER_ADDRESS} relayed transactions reached for this address.`, 429);
    const today = await relaysToday(acct.address).catch(() => null);
    if (today !== null && today >= GLOBAL) return bad(res, 'The relay has reached its daily limit. Send the transaction yourself.', 429);
    const bal = await c.getBalance({ address: acct.address });
    if (process.env.RELAY_DRY !== '1' && bal < 200_000_000_000_000n) return bad(res, 'The relay is out of gas money. Send the transaction yourself.', 503);

    // simulate, then send
    try { await c.simulateContract({ account: acct, address: chest, abi: CHEST_ABI, functionName: fn, args } as never); }
    catch (e: any) { return bad(res, `The chest would refuse this: ${e?.cause?.data?.errorName ?? e?.shortMessage ?? 'reverted'}`, 422); }
    if (process.env.RELAY_DRY === '1') return json(res, { ok: true, dry: true, simulated: fn });
    const w = createWalletClient({ account: acct, chain, transport: http(RPCS[0], { timeout: 12000 }) });
    const hash = await w.writeContract({ address: chest, abi: CHEST_ABI, functionName: fn, args } as never);
    for (const s of signers) await bump(s);
    const rc = await c.waitForTransactionReceipt({ hash, timeout: 20000 }).catch(() => null);
    return json(res, { ok: true, hash, status: rc?.status ?? 'pending', block: rc ? String(rc.blockNumber) : null, relayer: acct.address });
  } catch (e: any) { return bad(res, String(e?.shortMessage ?? e?.message ?? e).slice(0, 200), 500); }
}
