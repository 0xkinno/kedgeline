// Generate fresh wallets locally. Keys go to .keys/wallets.json (gitignored, mode 600). Only addresses are printed.
import { existsSync, writeFileSync, readFileSync, mkdirSync, chmodSync } from 'node:fs';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';

const path = '.keys/wallets.json';
mkdirSync('.keys', { recursive: true });
const roles = ['DEPLOYER', 'CREW_A', 'CREW_B', 'KEEPER'] as const;
let w: Record<string, { address: string; privateKey: string }> = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
for (const r of roles) if (!w[r]) { const pk = generatePrivateKey(); w[r] = { address: privateKeyToAccount(pk).address, privateKey: pk }; }
writeFileSync(path, JSON.stringify(w, null, 2), { mode: 0o600 });
chmodSync(path, 0o600);
for (const r of roles) console.log(r.padEnd(9), w[r].address);
