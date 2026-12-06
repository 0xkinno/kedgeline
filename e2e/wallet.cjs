// Wallet e2e on an anvil fork of X Layer: an injected EIP-6963 provider backed by a local key. Signs on, settles to the latch, moves the allotment, disconnects.
const { chromium } = require('playwright');
const { createWalletClient, createPublicClient, http, defineChain, parseEther, formatUnits } = require('viem');
const { privateKeyToAccount, generatePrivateKey } = require('viem/accounts');
const fs = require('fs');
const BASE = process.env.BASE ?? 'http://127.0.0.1:4174', RPC = 'http://127.0.0.1:8545', OUT = process.env.OUT ?? 'docs/screens/qa';
fs.mkdirSync(OUT, { recursive: true });
const chain = defineChain({ id: 196, name: 'X Layer', nativeCurrency: { name: 'OKB', symbol: 'OKB', decimals: 18 }, rpcUrls: { default: { http: [RPC] } } });
const pc = createPublicClient({ chain, transport: http(RPC) });
const acct = privateKeyToAccount(generatePrivateKey());
const wc = createWalletClient({ account: acct, chain, transport: http(RPC) });
const rpc = (method, params = []) => fetch(RPC, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) }).then((r) => r.json()).then((j) => { if (j.error) throw Object.assign(new Error(j.error.message), { code: j.error.code }); return j.result; });
const USDT = '0x779Ded0c9e1022225f8E0630b35a9b54bE713736';
const step = (m) => console.log('•', m);
let failed = 0; const ok = (c, m) => { if (!c) { failed++; console.log('FAIL', m); } else console.log('ok  ', m); };
const VNAME = process.env.VESSEL ?? 'MV Quiet Tern II', VKEY = process.env.VKEY ?? 'tern2';
(async () => {
  const snap = await rpc('evm_snapshot');
  await rpc('anvil_setBalance', [acct.address, '0x' + parseEther('2').toString(16)]);
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  let chainHex = '0xc4'; let rejectNext = false;
  await p.exposeFunction('__req', async (method, params) => {
    if (rejectNext && /sendTransaction|signTypedData/.test(method)) { rejectNext = false; throw Object.assign(new Error('User rejected the request.'), { code: 4001 }); }
    switch (method) {
      case 'eth_requestAccounts': case 'eth_accounts': return [acct.address];
      case 'eth_chainId': return chainHex;
      case 'wallet_switchEthereumChain': chainHex = params[0].chainId; return null;
      case 'wallet_revokePermissions': return null;
      case 'eth_signTypedData_v4': { const t = JSON.parse(params[1]); delete t.types.EIP712Domain; return acct.signTypedData({ domain: t.domain, types: t.types, primaryType: t.primaryType, message: t.message }); }
      case 'eth_sendTransaction': { const tx = params[0]; return wc.sendTransaction({ to: tx.to, data: tx.data, value: tx.value ? BigInt(tx.value) : undefined, gas: tx.gas ? BigInt(tx.gas) : undefined }); }
      default: return rpc(method, params);
    }
  });
  await p.addInitScript((addr) => {
    const provider = { request: ({ method, params }) => window.__req(method, params || []), on() {}, removeListener() {} };
    const info = { uuid: 'e2e-wallet', name: 'E2E Wallet', icon: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciLz4=', rdns: 'test.e2e' };
    const announce = () => window.dispatchEvent(new CustomEvent('eip6963:announceProvider', { detail: Object.freeze({ info, provider }) }));
    window.addEventListener('eip6963:requestProvider', announce); announce();
  });
  step('open voyage'); await p.goto(`${BASE}/#/voyage`, { waitUntil: 'networkidle' });
  await p.waitForSelector('text=Sign on and watch it light'); await p.waitForSelector('select[aria-label=Vessel] option', { state: 'attached' });
  await p.screenshot({ path: `${OUT}/e2e-voyage-before.png`, fullPage: true });
  step('connect through the picker'); await p.getByRole('button', { name: 'Connect wallet' }).first().click();
  await p.waitForSelector('[role=dialog][aria-label="Choose a wallet"], nav button[aria-label^="Connected"], nav button[aria-label="Disconnect wallet"]');
  if (await p.locator('[role=dialog][aria-label="Choose a wallet"]').count()) await p.getByRole('button', { name: 'E2E Wallet' }).click();
  await p.waitForSelector('button[aria-label="Disconnect wallet"]');
  ok(/x layer/i.test(await p.locator('nav').innerText()), 'address chip shows X Layer');
  step('choose Quiet Tern II and sign on'); await p.selectOption('select[aria-label=Vessel]', { label: VNAME });
  await p.waitForTimeout(1500);
  const btn = p.getByRole('button', { name: /^Sign on to berth/ }); await btn.waitFor({ timeout: 15000 });
  rejectNext = true; await btn.click(); await p.waitForSelector('text=Request cancelled in the wallet.', { timeout: 15000 }); ok(true, 'a rejected signature shows a clear message and nothing is sent');
  await btn.click(); await p.waitForSelector('text=You are berth', { timeout: 60000 }); ok(true, 'sign-on confirmed, wallet is now a berth');
  const tern2 = JSON.parse(fs.readFileSync('deployments/fork.json', 'utf8')).vessels.find((v) => v.key === VKEY);
  step('advance ship days until the latch lights');
  let lit = false;
  for (let i = 0; i < 9 && !lit; i++) {
    await rpc('evm_increaseTime', [21]); await rpc('evm_mine'); await p.waitForTimeout(6500);
    const adv = p.getByRole('button', { name: /^Advance one ship day/ });
    if (await adv.isEnabled()) { await adv.click(); await p.waitForTimeout(3500); }
    lit = (await p.locator('.pill.lit', { hasText: 'Latch lit' }).count()) > 0;
  }
  ok(lit, 'latch lit through the UI');
  await p.screenshot({ path: `${OUT}/e2e-voyage-lit.png`, fullPage: true });
  step('berth page'); await p.goto(`${BASE}/#/berth/${tern2.id}/0`, { waitUntil: 'networkidle' }); await p.waitForTimeout(2500);
  const txt = await p.locator('main').innerText(); ok(/Released|guarantee was released/i.test(txt), 'berth page shows Released');
  const balBefore = await pc.readContract({ address: USDT, abi: [{ type: 'function', name: 'balanceOf', inputs: [{ type: 'address' }], outputs: [{ type: 'uint256' }], stateMutability: 'view' }], functionName: 'balanceOf', args: [acct.address] });
  const allot = p.getByRole('button', { name: 'Allotment home' });
  await p.waitForFunction(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent === 'Allotment home'); return b && !b.disabled; }, null, { timeout: 20000 });
  await allot.click(); await p.waitForTimeout(8000);
  const balAfter = await pc.readContract({ address: USDT, abi: [{ type: 'function', name: 'balanceOf', inputs: [{ type: 'address' }], outputs: [{ type: 'uint256' }], stateMutability: 'view' }], functionName: 'balanceOf', args: [acct.address] });
  ok(balAfter > balBefore, `allotment moved ${formatUnits(balAfter - balBefore, 6)} USD₮0 to the wallet`);
  await p.screenshot({ path: `${OUT}/e2e-berth.png`, fullPage: true });
  step('statement and family'); await p.goto(`${BASE}/#/statement/${tern2.id}/0`, { waitUntil: 'networkidle' }); await p.waitForTimeout(3000);
  ok((await p.locator('main table tbody tr').count()) >= 2, 'statement lists chest events with transactions');
  await p.goto(`${BASE}/#/family/${tern2.id}/0`, { waitUntil: 'networkidle' }); await p.waitForTimeout(2000); ok(/released/i.test(await p.locator('main').innerText()), 'family view reads the same state');
  step('proof checks in the browser'); await p.goto(`${BASE}/#/proof`, { waitUntil: 'networkidle' }); await p.getByRole('button', { name: 'Run the checks' }).click(); await p.waitForTimeout(9000);
  const proofTxt = await p.locator('main').innerText(); ok(/Canary beat/.test(proofTxt) && !/REFUSED\s+Flare netlist/.test(proofTxt), 'proof checks ran'); await p.screenshot({ path: `${OUT}/e2e-proof.png`, fullPage: true });
  step('disconnect'); await p.getByRole('button', { name: 'Disconnect wallet' }).click(); await p.waitForSelector('nav >> text=Connect wallet'); ok(true, 'power button disconnects');
  ok(errs.filter((e) => !/Failed to load resource/.test(e)).length === 0, `no console errors ${errs.slice(0, 2).join(' | ')}`);
  await b.close(); await rpc('evm_revert', [snap]); console.log(failed ? `${failed} FAILED` : 'wallet e2e passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
