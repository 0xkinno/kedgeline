// Fill docs/README.tmpl.md from FACTS and the deployment record. Run: npx tsx scripts/render-readme.ts
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const F = JSON.parse(readFileSync('docs/FACTS.json', 'utf8'));
const dep = existsSync('deployments/xlayer.json') ? JSON.parse(readFileSync('deployments/xlayer.json', 'utf8')) : null;
const live = process.env.LIVE_URL ?? (existsSync('docs/live-url.txt') ? readFileSync('docs/live-url.txt', 'utf8').trim() : 'https://kedgeline.vercel.app');
const video = existsSync('docs/video-url.txt') ? readFileSync('docs/video-url.txt', 'utf8').trim() : 'to be linked before submission';
const site = dep?.site?.name ?? null;
const nf = (n: number) => n.toLocaleString('en-US');
const ex = 'https://www.oklink.com/xlayer';
const proofNet = F.proof.transitions.onMainnet ? 'xlayer' : 'fork';
const S = F.sourced;
const j = (f: string) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null);
const voy = j('data/voyage-tern1-xlayer.json'), ref = j('data/refusals-xlayer.json');
const tx = (h?: string) => (h ? `[\`${h.slice(0, 10)}…${h.slice(-6)}\`](${ex}/tx/${h})` : 'recorded after mainnet deployment');
const testimony = ref?.results?.find((r: any) => r.label.startsWith('testimony from 2 of 3'))?.tx;
const released = voy?.steps?.find((x: any) => x.kind === 'released')?.tx;
const allot = j('data/allotment-xlayer.json'), relay = j('data/relay-xlayer.json'), comm = F.community;
const m: Record<string, string> = {
  ALLOT_AMOUNT: allot?.amount ?? 'pending', ALLOT_OPEN: tx(allot?.openTx), ALLOT_TRANSFER: tx(allot?.transferTx), RELAY_SIGNON: tx(relay?.signOn?.tx), RELAY_TESTIFY: tx(relay?.testify?.tx),
  COMMUNITY_N: String(comm?.outsideTeam ?? 0), COMMUNITY_LINE: comm ? `Every seafarer who signs on leaves owning a TapeOut chip: ${comm.outsideTeam} outside the team so far.` : '',
  TRANSITIONS_BADGE: `${F.proof.transitions.matched}%2F${F.proof.transitions.total}`, REFUSALS_BADGE: ref ? `${ref.results.filter((r: any) => r.ok).length}%2F${ref.results.length}` : 'pending', CHEST_ADDR: dep?.chest?.address ?? '0x',
  TESTIMONY_TX: tx(testimony), RELEASE_TX: tx(released), REFUSALS_OK: ref ? `${ref.results.filter((r: any) => r.ok).length} of ${ref.results.length}` : 'pending',
  SOURCIFY: dep?.sourcify ? `[exact match on Sourcify](https://repo.sourcify.dev/196/${dep.chest.address})` : 'not verified yet',
  CREW_MODULE: dep ? `[\`${dep.chest.crewModule}\`](${ex}/address/${dep.chest.crewModule})` : 'pending',
  VESSELS: String(dep?.vessels?.length ?? 0), BERTHS: String(dep?.vessels?.reduce((n: number, v: any) => n + v.berths.length, 0) ?? 0),
  MONTHLY: F.wages.monthlyUsdt0, FARE: F.wages.fareUsdt0, RESERVE_BERTH: F.wages.reservePerBerthUsdt0,
  SITE_GATEWAY: dep?.site?.gateway ?? '', FLARE_TX: tx(dep?.circuits?.flare?.tx), GANGWAY_TX: tx(dep?.circuits?.gangway?.tx), CHEST_TX: tx(dep?.chest?.tx),
  LIVE_URL: live, VIDEO: video,
  NETWORK_BADGE: dep ? '[X Layer mainnet](https://www.oklink.com/xlayer)' : 'X Layer mainnet (deployment pending)',
  SITE_LINE: site ? `[\`${site}\`](${dep.site.gateway}), ${dep.site.files} files, ${dep.site.chunks} chunks, read back byte for byte` : 'not published yet; see the truth table',
  FLARE_ID: dep?.circuits?.flare?.id ?? 'pending', GANGWAY_ID: dep?.circuits?.gangway?.id ?? 'pending', HARBOUR_ID: dep?.circuits?.harbour?.id ?? 'pending',
  CHEST_LINE: dep ? `[\`${dep.chest.address}\`](${ex}/address/${dep.chest.address})` : 'pending mainnet deployment',
  ITF_SEAFARERS: nf(S.itf_2025_seafarers_abandoned), ITF_SHIPS: nf(S.itf_2025_ships), ITF_OWED: nf(S.itf_2025_owed_usd), ITF_RECOVERED: nf(S.itf_2025_recovered_usd),
  GANGWAY_NAND: String(F.chips.gangway.nand), FLARE_NAND: String(F.chips.flare.nand), FLARE_LATCH: String(F.chips.flare.latch),
  TRANSITIONS: nf(F.proof.transitions.total), TRANSITIONS_MATCHED: nf(F.proof.transitions.matched), GANGWAY_INPUTS: String(F.proof.gangway.inputs), GANGWAY_MATCHED: String(F.proof.gangway.matched),
  PROOF_NET: proofNet, XCHECK_MISMATCH: String(F.proof.referenceCrosscheck.flare.mismatches),
  CASES_REPLAYED: nf(F.cases.replayed), CASES_ROWS: nf(F.cases.rows), CASES_SEAFARERS: nf(F.cases.seafarers), CASES_OWED: nf(F.cases.crewMonthsOwed), CASES_COVERED: String(F.cases.coveredShare),
  CASES_FULL: nf(F.cases.casesFullyCovered), CASES_NODATA: nf(F.cases.noMonthsData), CASES_RETRIEVED: F.cases.retrieved,
  SIM_VOYAGES: nf(F.simulation.voyages), SIM_FALSE: String(F.simulation.falseLights), SIM_MISSED: String(F.simulation.missedLights),
  FEE_PCT: (F.wages.protocolFeeBps / 100).toFixed(2),
  EVIDENCE_LINE: dep ? 'recorded on X Layer mainnet, every transaction listed' : 'recorded on a mainnet fork; mainnet record follows deployment',
  LIVE_CIRCUITS: dep ? 'Live on X Layer mainnet' : 'Rehearsed on a mainnet fork, mainnet pending', LIVE_CHEST: dep ? 'Live on X Layer mainnet' : 'Rehearsed on a mainnet fork, mainnet pending',
  LIVE_SITE: site ? 'Published' : 'Not published',
};
let t = readFileSync('docs/README.tmpl.md', 'utf8');
t = t.replace(/\{\{([A-Z_]+)\}\}/g, (_, k) => { if (!(k in m)) throw new Error('missing token ' + k); return m[k]; });
writeFileSync('README.md', t);
console.log('README.md written,', t.length, 'bytes');
