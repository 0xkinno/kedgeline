// Counts the seafarers outside the team who hold a berth chip: reads every berth from the chest on X Layer and removes the team wallets.
// Writes data/community-xlayer.json. The team list is data/team-wallets.json (addresses we created, funded or operate).
import { readFileSync, writeFileSync } from 'node:fs';
import { createPublicClient, http } from 'viem';
const dep = JSON.parse(readFileSync('deployments/xlayer.json', 'utf8'));
const abi = JSON.parse(readFileSync('src/chain/chest.abi.json', 'utf8'));
const keys = JSON.parse(readFileSync('.keys/wallets.json', 'utf8'));
const team: Record<string, string> = Object.fromEntries(Object.entries<any>(keys).filter(([, v]) => v.address).map(([k, v]) => [v.address.toLowerCase(), k]));
writeFileSync('data/team-wallets.json', JSON.stringify({ note: 'Addresses created, funded or operated by the team. Everyone else who holds a berth chip is counted as outside the team.', addresses: Object.fromEntries(Object.entries(team).map(([a, k]) => [a, k])) }, null, 2) + '\n');
const c = createPublicClient({ transport: http('https://xlayer.drpc.org') });
const holders: Record<string, { vessel: string; berth: number }[]> = {};
let aboard = 0, berths = 0;
for (const v of dep.vessels) for (let i = 0; i < 64; i++) {
  let b: any; try { b = await c.readContract({ address: dep.chest.address, abi, functionName: 'berth', args: [BigInt(v.id), i] }); } catch { break; }
  berths++;
  const crew = String(b.crew ?? b[0] ?? '').toLowerCase();
  if (crew && crew !== '0x0000000000000000000000000000000000000000') { aboard++; (holders[crew] ??= []).push({ vessel: v.name, berth: i }); }
}
const outside = Object.entries(holders).filter(([a]) => !team[a]);
const res = { at: new Date().toISOString(), berths, aboard, holders: Object.keys(holders).length, outsideTeam: outside.length, outside: outside.map(([address, where]) => ({ address, where })), team: Object.entries(holders).filter(([a]) => team[a]).map(([address, where]) => ({ address, label: team[address], where })) };
writeFileSync('data/community-xlayer.json', JSON.stringify(res, null, 2) + '\n');
console.log(JSON.stringify(res, null, 1));
