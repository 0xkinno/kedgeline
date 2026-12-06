// Probe 1: does ERC6551Registry.createAccount deploy a berth container for gas only (no Opener.open)?
// Can the NFT holder then execute a USD₮0 transfer out of it?
import { encodeFunctionData, parseEther, zeroHash, getAddress, type Hex } from 'viem';
import { pub, test, impersonate } from '../lib/chain';
import { XLAYER } from '../../src/chain/addresses';
import { circuitsAbi, transistorsAbi, registryAbi, openerAbi, accountAbi, erc20Abi } from '../../src/chain/abis';
import { compileBerth } from '../../src/chips/berth';
import { encode, toHex } from '../../src/core/tap02';

const p = pub(); const t = test();
const owner = '0x1111111111111111111111111111111111111111' as const;
const sailor = '0x2222222222222222222222222222222222222222' as const;
await t.setBalance({ address: owner, value: parseEther('5') });
await t.setBalance({ address: sailor, value: parseEther('1') });
const w = await impersonate(owner);
const cpu = XLAYER.hubProcessor212;
const tr = await p.readContract({ address: cpu, abi: circuitsAbi, functionName: 'transistors' });
const [mp, pf, fee] = await Promise.all([
  p.readContract({ address: tr, abi: transistorsAbi, functionName: 'mintPrice' }),
  p.readContract({ address: tr, abi: transistorsAbi, functionName: 'protocolFee' }),
  p.readContract({ address: cpu, abi: circuitsAbi, functionName: 'TAPEOUT_FEE' }),
]);
console.log({ mintPrice: mp, protocolFee: pf, tapeoutFee: fee });
await p.waitForTransactionReceipt({ hash: await w.writeContract({ address: tr, abi: transistorsAbi, functionName: 'mint', args: [0n, 1n], value: mp + pf }) });
const nl = toHex(encode(compileBerth().recs));
const hash = await w.writeContract({ address: cpu, abi: circuitsAbi, functionName: 'tapeout', args: [nl, 1, 1], value: fee });
const rc = await p.waitForTransactionReceipt({ hash });
const id = await p.readContract({ address: cpu, abi: circuitsAbi, functionName: 'nextId' });
console.log('berth circuit id', id, 'gas', rc.gasUsed);
const openerAcct = await p.readContract({ address: XLAYER.opener, abi: openerAbi, functionName: 'accountOf', args: [cpu, id] });
console.log('opener.accountOf', openerAcct, 'isOpened', await p.readContract({ address: XLAYER.opener, abi: openerAbi, functionName: 'isOpened', args: [cpu, id] }));
const code0 = await p.getCode({ address: openerAcct });
console.log('code before createAccount:', code0 ? code0.length : 0);
// find the implementation the Opener uses: try the documented account proxy implementation
const impl = '0xac4f791353ee9f06e2c50ae4c34680d28ea52a57' as const;
const pred = await p.readContract({ address: XLAYER.erc6551Registry, abi: registryAbi, functionName: 'account', args: [impl, zeroHash, 196n, cpu, id] });
console.log('registry.account(documented impl)', pred, 'matches opener:', pred.toLowerCase() === openerAcct.toLowerCase());
const ca = await w.writeContract({ address: XLAYER.erc6551Registry, abi: registryAbi, functionName: 'createAccount', args: [impl, zeroHash, 196n, cpu, id] });
const car = await p.waitForTransactionReceipt({ hash: ca });
console.log('createAccount gas', car.gasUsed, 'status', car.status);
console.log('code after createAccount bytes:', ((await p.getCode({ address: openerAcct })) ?? '0x').length / 2 - 1);
console.log('account owner() =', await p.readContract({ address: openerAcct, abi: accountAbi, functionName: 'owner' }), '(NFT holder is', owner, ')');
// Fund the account with USD₮0 (set storage via impersonating a whale is unnecessary: use a real holder)
const whale = '0x1E4a5963aBFD975d8c9021ce480b42188849D41d' as const; // placeholder, replaced by balance search below
void whale; void sailor; void encodeFunctionData; void erc20Abi; void getAddress;
