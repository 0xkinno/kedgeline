// Records one relayed sign-on and one relayed crew report on X Layer mainnet. The sailor wallet is new and holds no OKB: the relayer pays.
// It runs the same handler the Vercel function runs (api/relay.ts) with the relayer key from .keys/wallets.json. KEDGELINE_GO=yes to send.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { createWalletClient, http, createPublicClient, formatEther } from 'viem';
import handler from '../api/relay.ts';
import { MONTHLY, FARE, TERM_DAYS } from './lib/plan';
import { TERMS_HASH, articlesTypes, testimonyTypes, domain } from './lib/chest';

const keysPath = '.keys/wallets.json';
const keys = JSON.parse(readFileSync(keysPath, 'utf8'));
if (process.env.KEDGELINE_GO !== 'yes') { console.log('dry: set KEDGELINE_GO=yes'); process.exit(0); }
process.env.RELAYER_PRIVATE_KEY = keys.RELAYER.privateKey;
if (!keys.SAILOR) { const k = generatePrivateKey(); keys.SAILOR = { address: privateKeyToAccount(k).address, privateKey: k }; writeFileSync(keysPath, JSON.stringify(keys, null, 2)); }
const dep = JSON.parse(readFileSync('deployments/xlayer.json', 'utf8'));
const chest = dep.chest.address as `0x${string}`;
const vesselId = BigInt(dep.vessels.find((v: any) => v.key === 'dawn').id);
const acct = privateKeyToAccount(keys.SAILOR.privateKey);
const chain = { id: 196, name: 'X Layer', nativeCurrency: { name: 'OKB', symbol: 'OKB', decimals: 18 }, rpcUrls: { default: { http: ['https://xlayer.drpc.org'] } } } as const;
const wc = createWalletClient({ account: acct, chain, transport: http() });
const pub = createPublicClient({ chain, transport: http() });
console.log('sailor', acct.address, 'OKB', formatEther(await pub.getBalance({ address: acct.address })));
const call = (body: unknown) => new Promise<any>((ok) => handler({ method: 'POST', body }, { statusCode: 200, setHeader() {}, end(s: string) { ok({ code: this.statusCode, ...JSON.parse(s) }); } }));

const out: any = existsSync('data/relay-xlayer.json') ? JSON.parse(readFileSync('data/relay-xlayer.json', 'utf8')) : { relayer: keys.RELAYER.address, sailor: acct.address, vessel: String(vesselId) };
const a = { vesselId, berthIndex: 0, crew: acct.address, monthlyWage: MONTHLY, fare: FARE, termDays: TERM_DAYS, termsHash: TERMS_HASH };
if (!out.signOn) {
  const sig = await wc.signTypedData({ domain: domain(chest), types: articlesTypes, primaryType: 'Articles', message: a });
  const r = await call({ kind: 'signOn', vesselId: String(vesselId), berthIndex: 0, articles: { crew: a.crew, monthlyWage: String(a.monthlyWage), fare: String(a.fare), termDays: a.termDays, termsHash: a.termsHash }, sig });
  console.log('signOn', r); if (!r.ok) process.exit(1);
  out.signOn = { tx: r.hash, block: r.block, status: r.status }; writeFileSync('data/relay-xlayer.json', JSON.stringify(out, null, 2));
}
await new Promise((r) => setTimeout(r, 6000));
if (!out.testify) {
  const day = 0;
  const sig = await wc.signTypedData({ domain: domain(chest), types: testimonyTypes, primaryType: 'Testimony', message: { vesselId, kind: 1, day, berthIndex: 0 } });
  const r = await call({ kind: 'testify', vesselId: String(vesselId), reportKind: 1, day, sigs: [{ berthIndex: 0, sig }] });
  console.log('testify', r); if (!r.ok) process.exit(1);
  out.testify = { tx: r.hash, block: r.block, status: r.status, reportKind: 1, day }; writeFileSync('data/relay-xlayer.json', JSON.stringify(out, null, 2));
}
console.log('sailor OKB after', formatEther(await pub.getBalance({ address: acct.address })), JSON.stringify(out));
