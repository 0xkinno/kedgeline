// Bridges USDT from BNB Chain to X Layer through Relay: part lands as native OKB, part as USD₮0.
// Usage: npx tsx scripts/fund-bridge.ts <usdtForOkb> <usdtForUsdt0> [--live]   (amounts in USDT, dry run by default)
import { readFileSync } from 'node:fs';
import { createPublicClient, createWalletClient, http, parseUnits, type Hex } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { bsc } from 'viem/chains';

const keys = JSON.parse(readFileSync('.keys/wallets.json', 'utf8'));
const acct = privateKeyToAccount(keys.DEPLOYER.privateKey as Hex);
const BSC_USDT = '0x55d398326f99059fF775485246999027B3197955';
const targets = [
  { name: 'OKB', cur: '0x0000000000000000000000000000000000000000', amt: process.argv[2] },
  { name: 'USD₮0', cur: '0x779Ded0c9e1022225f8E0630b35a9b54bE713736', amt: process.argv[3] },
];
const live = process.argv.includes('--live');
const pub = createPublicClient({ chain: bsc, transport: http('https://bsc-dataseed.bnbchain.org') });
const wal = createWalletClient({ account: acct, chain: bsc, transport: http('https://bsc-dataseed.bnbchain.org') });

for (const t of targets) {
  if (!Number(t.amt)) continue;
  const body = { user: acct.address, recipient: acct.address, originChainId: 56, destinationChainId: 196, originCurrency: BSC_USDT, destinationCurrency: t.cur, amount: parseUnits(t.amt, 18).toString(), tradeType: 'EXACT_INPUT' };
  const q: any = await (await fetch('https://api.relay.link/quote/v2', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json();
  if (!q.steps) throw new Error(`${t.name}: ${JSON.stringify(q)}`);
  console.log(`${t.name}: pay ${t.amt} USDT, receive ${q.details.currencyOut.amountFormatted}, relay fee usd ${q.fees?.relayer?.amountUsd}`);
  if (!live) continue;
  let requestId: string | undefined;
  for (const s of q.steps) {
    requestId = s.requestId ?? requestId;
    for (const it of s.items) {
      const d = it.data;
      const hash = await wal.sendTransaction({ to: d.to, data: d.data, value: BigInt(d.value ?? 0), chain: bsc });
      const r = await pub.waitForTransactionReceipt({ hash });
      console.log(`  ${s.id} ${hash} ${r.status}`);
      if (r.status !== 'success') throw new Error('step reverted');
    }
  }
  for (let i = 0; i < 60; i++) {
    const st: any = await (await fetch(`https://api.relay.link/intents/status/v3?requestId=${requestId}`)).json();
    console.log(`  status ${st.status}`);
    if (st.status === 'success') break;
    if (['failure', 'refund'].includes(st.status)) throw new Error(`relay ${st.status}`);
    await new Promise((r) => setTimeout(r, 4000));
  }
}
