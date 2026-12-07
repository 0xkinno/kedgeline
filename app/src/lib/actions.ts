import { encodeFunctionData, formatEther, type WalletClient } from 'viem';
import { client, chestAbi, erc20Abi, circuitsAbi } from './chain';
import { CHEST, XLAYER } from './data';
import { TERMS_HASH, articlesTypes, testimonyTypes, repatTypes, repatConfirmTypes, signOffTypes, domain } from '@root/chain/eip712';
import { accountAbi, openerAbi } from '@root/chain/abis';

type Log = (line: string) => void;
const dom = () => domain(CHEST!);

/** Decode a viem error into the contract's own error name when there is one. */
export function reason(e: any): string {
  const name = e?.cause?.data?.errorName ?? e?.data?.errorName ?? e?.walk?.((x: any) => x?.data?.errorName)?.data?.errorName;
  const args = e?.cause?.data?.args ?? [];
  if (name) return `${name}${args.length ? `(${args.map(String).join(', ')})` : ''}`;
  const m = /custom error (0x[0-9a-f]{8})/i.exec(String(e?.message ?? e?.details ?? ''));
  if (m) return `The contract refused the call (${m[1]}).`;
  if (e?.code === 4001 || /user rejected|denied/i.test(String(e?.message))) return 'Request cancelled in the wallet.';
  return String(e?.shortMessage ?? e?.message ?? e).slice(0, 240);
}

/** The free relay: the sailor signs, the relay sends. It cannot change what was signed, because the chest checks the signature itself. */
export const relayOn = () => { try { return localStorage.getItem('kedgeline.relay') !== '0'; } catch { return true; } };
export const setRelay = (on: boolean) => { try { localStorage.setItem('kedgeline.relay', on ? '1' : '0'); } catch { /* private mode */ } };
const bigJson = (_: string, v: unknown) => (typeof v === 'bigint' ? v.toString() : v);
async function viaRelay(body: unknown, log: Log): Promise<{ hash: `0x${string}`; rc: any } | null> {
  log('Sending your signature through the free relay…');
  try {
    const r = await fetch('/api/relay', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body, bigJson) });
    const j = await r.json();
    if (!j.ok) { log(`The relay said: ${j.error}`); return null; }
    log(`Sent ${String(j.hash).slice(0, 12)}…, waiting for the block…`);
    const rc = await client.waitForTransactionReceipt({ hash: j.hash });
    if (rc.status !== 'success') throw new Error('The transaction reverted on chain.');
    log(`Confirmed in block ${rc.blockNumber}. You paid no gas.`);
    return { hash: j.hash, rc };
  } catch (e: any) { log(`The relay could not be reached (${String(e?.message ?? e).slice(0, 80)}).`); return null; }
}

async function send(wc: WalletClient, fn: string, args: unknown[], log: Log) {
  const account = wc.account!;
  log(`Checking ${fn} against current chain state…`);
  const { request } = await client.simulateContract({ address: CHEST!, abi: chestAbi, functionName: fn, args, account } as never);
  log('Waiting for your wallet to confirm…');
  const hash = await wc.writeContract({ ...(request as object), chain: wc.chain, account } as never);
  log(`Sent ${hash.slice(0, 12)}…, waiting for the block…`);
  const rc = await client.waitForTransactionReceipt({ hash });
  if (rc.status !== 'success') throw new Error('The transaction reverted on chain.');
  log(`Confirmed in block ${rc.blockNumber}.`);
  return { hash, rc };
}

export async function signOn(wc: WalletClient, vesselId: bigint, i: number, berth: any, log: Log) {
  const a = { vesselId, berthIndex: i, crew: wc.account!.address, monthlyWage: berth.monthlyWage as bigint, fare: berth.fare as bigint, termDays: Number(berth.termDays), termsHash: berth.termsHash ?? TERMS_HASH };
  log('Your wallet will ask you to sign your Articles, which is your sign-on agreement: vessel, berth, wage and term. The wallet may call it an Unknown Signature Type because it is a structured message, not a payment. Nothing is spent by signing.');
  const sig = await wc.signTypedData({ account: wc.account!, domain: dom(), types: articlesTypes, primaryType: 'Articles', message: a });
  if (relayOn()) {
    const r = await viaRelay({ kind: 'signOn', vesselId, berthIndex: i, articles: { crew: a.crew, monthlyWage: a.monthlyWage, fare: a.fare, termDays: a.termDays, termsHash: a.termsHash }, sig }, log);
    if (r) return r;
    log('Falling back to sending it yourself. This needs a little OKB for gas.');
  }
  return send(wc, 'signOn', [vesselId, i, a, sig], log);
}
export const settle = (wc: WalletClient, vesselId: bigint, log: Log, maxDays = 1) => send(wc, 'settle', [vesselId, maxDays], log);
export const requestRepatriation = async (wc: WalletClient, vesselId: bigint, i: number, log: Log) => {
  const sig = await wc.signTypedData({ account: wc.account!, domain: dom(), types: repatTypes, primaryType: 'Repatriation', message: { vesselId, berthIndex: i } });
  return send(wc, 'requestRepatriation', [vesselId, i, sig], log);
};
export const confirmRepatriation = async (wc: WalletClient, vesselId: bigint, i: number, log: Log) => {
  const sig = await wc.signTypedData({ account: wc.account!, domain: dom(), types: repatConfirmTypes, primaryType: 'RepatriationConfirm', message: { vesselId, berthIndex: i } });
  return send(wc, 'confirmRepatriation', [vesselId, i, sig], log);
};
export const signOff = async (wc: WalletClient, vesselId: bigint, i: number, log: Log) => {
  const sig = await wc.signTypedData({ account: wc.account!, domain: dom(), types: signOffTypes, primaryType: 'SignOff', message: { vesselId, berthIndex: i } });
  return send(wc, 'signOff', [vesselId, i, sig], log);
};
export const signTestimony = (wc: WalletClient, vesselId: bigint, kind: number, day: number, i: number) =>
  wc.signTypedData({ account: wc.account!, domain: dom(), types: testimonyTypes, primaryType: 'Testimony', message: { vesselId, kind, day, berthIndex: i } });
export const submitTestimony = async (wc: WalletClient, vesselId: bigint, kind: number, day: number, sigs: { berthIndex: number; sig: `0x${string}` }[], log: Log) => {
  if (relayOn()) {
    const r = await viaRelay({ kind: 'testify', vesselId, reportKind: kind, day, sigs }, log);
    if (r) return r;
    log('Falling back to sending it yourself. This needs a little OKB for gas.');
  }
  return send(wc, 'testify', [vesselId, kind, day, sigs], log);
};
export const pokeRepatriation = (wc: WalletClient, vesselId: bigint, log: Log) => send(wc, 'pokeRepatriation', [vesselId], log);
export const withdrawSurplus = (wc: WalletClient, vesselId: bigint, amount: bigint, log: Log) => send(wc, 'withdrawSurplus', [vesselId, amount], log);
export const claimPending = (wc: WalletClient, account: `0x${string}`, log: Log) => send(wc, 'claim', [account], log);

/** Owner flow. USD₮0 approval first, then the chest call. */
export async function approveUsdt(wc: WalletClient, amount: bigint, log: Log) {
  const owner = wc.account!.address;
  const have = (await client.readContract({ address: XLAYER.usdt0 as `0x${string}`, abi: erc20Abi, functionName: 'allowance', args: [owner, CHEST!] })) as bigint;
  if (have >= amount) { log('Allowance already covers this amount.'); return; }
  log('Approve USD₮0 for the chest in your wallet…');
  const hash = await wc.writeContract({ address: XLAYER.usdt0 as `0x${string}`, abi: erc20Abi, functionName: 'approve', args: [CHEST!, amount], chain: wc.chain, account: wc.account! } as never);
  await client.waitForTransactionReceipt({ hash }); log('Approval confirmed.');
}
export const registerVessel = (wc: WalletClient, name: string, imoHash: `0x${string}`, shipDay: number, th: number, log: Log) => send(wc, 'registerVessel', [name, imoHash, shipDay, th], log);
export const lockReserve = async (wc: WalletClient, vesselId: bigint, amount: bigint, log: Log) => { await approveUsdt(wc, amount + amount / 100n + 10n, log); return send(wc, 'lockReserve', [vesselId, amount], log); };
export const fundRunning = async (wc: WalletClient, vesselId: bigint, amount: bigint, log: Log) => { await approveUsdt(wc, amount, log); return send(wc, 'fundRunning', [vesselId, amount], log); };

/** Allotment home: the berth account must be opened once (TapeOut charges a fee for that), then its holder moves the USD₮0 out. */
export async function allotmentHome(wc: WalletClient, circuits: `0x${string}`, tokenId: bigint, account: `0x${string}`, to: `0x${string}`, amount: bigint, log: Log) {
  const opened = (await client.readContract({ address: XLAYER.opener as `0x${string}`, abi: openerAbi, functionName: 'isOpened', args: [circuits, tokenId] })) as boolean;
  if (!opened) {
    const fee = (await client.readContract({ address: XLAYER.opener as `0x${string}`, abi: openerAbi, functionName: 'FEE' })) as bigint;
    log(`Opening the berth account once. TapeOut charges ${formatEther(fee)} OKB for this.`);
    const h = await wc.writeContract({ address: XLAYER.opener as `0x${string}`, abi: openerAbi, functionName: 'open', args: [circuits, tokenId], value: fee, chain: wc.chain, account: wc.account! } as never);
    const r0 = await client.waitForTransactionReceipt({ hash: h });
    if (r0.status !== 'success') throw new Error('Opening the berth account reverted on chain.');
  }
  const data = encodeFunctionData({ abi: erc20Abi, functionName: 'transfer', args: [to, amount] });
  const execFee = (await client.readContract({ address: XLAYER.hubProcessor212 as `0x${string}`, abi: circuitsAbi, functionName: 'TAPEOUT_FEE' })) as bigint;
  log(`Confirm the transfer in your wallet. The berth account charges a ${formatEther(execFee)} OKB protocol fee per move.`);
  const hash = await wc.writeContract({ address: account, abi: accountAbi, functionName: 'execute', args: [XLAYER.usdt0 as `0x${string}`, 0n, data, 0], value: execFee, chain: wc.chain, account: wc.account! } as never);
  const rc = await client.waitForTransactionReceipt({ hash });
  if (rc.status !== 'success') throw new Error('The transfer reverted on chain.');
  log(`Moved in block ${rc.blockNumber}.`); return { hash, rc };
}
