<p align="center"><img src="app/public/mark.svg" width="72" alt="Kedgeline mark: a kedge anchor whose crown is a chip"></p>
<h1 align="center">Kedgeline</h1>
<p align="center"><b>Four months of crew wages, on board before a sailor signs on.<br>A TapeOut chip on X Layer releases them the day he is abandoned.</b></p>
<p align="center"><a href="{{LIVE_URL}}">Live app</a> · <a href="https://github.com/0xkinno/kedgeline/actions">CI</a> · {{NETWORK_BADGE}} · MIT</p>
<p align="center"><img src="docs/screens/landing.png" width="100%" alt="The Kedgeline landing page: a chip die in three-quarter view with mooring lines to a ship at anchor and plates showing a berth, a wage ledger, the Flare readout, a harbour notice and the chip proof"></p>

Kedgeline is a wage guarantee for seafarers. A shipowner locks four months of each berth's wages and the fare home before anyone signs on. Wages arrive every ship day in a berth account the sailor owns. When the Maritime Labour Convention's abandonment rule is met, a TapeOut chip lights a latch nobody can unlight, and the whole reserve moves to the crew.

| | |
|---|---|
| Live app | {{LIVE_URL}} (no login) |
| Watch a voyage (judges) | {{LIVE_URL}}/#/voyage |
| Onchain copy (DeWEB) | {{SITE_LINE}} |
| Demo video (3:00 maximum) | {{VIDEO}} |
| Processor and circuits | Processor #212 `0xAa13ae45b0B2D52f210Ad7Ef12997113a0ebAF21` (hub compatible) · Flare circuit #{{FLARE_ID}} · Gangway circuit #{{GANGWAY_ID}} · harbour circuit #{{HARBOUR_ID}} and berth circuits on the same processor |
| Wage chest | {{CHEST_LINE}} |
| TapeOut features used | circuits (NAND, LATCH), `step()`, circuit NFTs and their ERC-6551 containers, TapeSend, TapeKit; DeWEB when the site is published (see the truth table) |

<table>
<tr>
<td width="50%"><img src="docs/screens/voyage.png" width="100%" alt="The voyage page with a recorded voyage as a timeline of transactions"></td>
<td width="50%"><img src="docs/screens/berth.png" width="100%" alt="A sailor's berth page: reserve on board, unpaid days and the action buttons"></td>
</tr>
<tr>
<td width="50%"><img src="docs/screens/chip.png" width="100%" alt="The Flare chip die with every gate drawn as a cell"></td>
<td width="50%"><img src="docs/screens/proof.png" width="100%" alt="The proof page with the browser checks and the transaction list"></td>
</tr>
</table>

## The problem: day 63 at anchor

A wiper signs on for a contract that says wages arrive monthly. In the second month they stop. The ship sits at anchor and the owner stops answering. Sameer, in this README, is a composite drawn from cases on the ITF abandonment list; the method note is in [docs/MOMENT.md](docs/MOMENT.md).

The Maritime Labour Convention already says what happens: two months without pay is abandonment, and a financial security must cover up to four months of wages and the trip home. The rule exists. The wait is the problem.

| Fact | Value | Source |
|---|---|---|
| Seafarers abandoned in 2025 | {{ITF_SEAFARERS}} across {{ITF_SHIPS}} ships | [ITF](https://www.itfseafarers.org/en/news/seafarer-abandonment-crisis-thousands-left-behind-shippings-worst-year-record) |
| Wages owed in 2025 | USD {{ITF_OWED}} | same |
| Recovered and returned | USD {{ITF_RECOVERED}} | same |
| One insurer took | 8 months to accept liability | [ITF paper to the IMO, LEG 105/4/3](https://www.itfglobal.org/sites/default/files/node/resources/files/2018%20LEG%20105-4-3%20-%20Implementation%20of%20the%20financial%20security%20requirement%20under%20MLC%2C%202006%2C%20as%20amended%2C%20for%20the...%20%28ITF%29.pdf) |
| Abandonment trigger | 2 months of unpaid wages | [MLC, Standard A2.5.2](https://faqmlc.ilo.org/en/knowledgebase-category/c25/c252b) |
| Security must cover | up to 4 months of wages | [MLC, Standard A2.5.2](https://faqmlc.ilo.org/en/knowledgebase-category/c25/c252d) |

Each quote is asserted by `tests/sources.test.ts` and re-checked against the live pages by `scripts/verify-sources.ts`.

## What Kedgeline does: three rules

1. **No reserve, no sign-on.** The Gangway chip ({{GANGWAY_NAND}} NAND) checks six conditions and refuses with a readable code.
2. **Wages arrive daily.** Each ship day the chest pays a berth its day wage from the running fund, straight to the berth account the sailor owns.
3. **The latch lights once.** The Flare chip counts unpaid days. At the threshold it lights a latch, and the whole reserve is released. A late payment afterwards changes nothing.

## Explore in two minutes

1. Open the [voyage page]({{LIVE_URL}}/#/voyage). The first panel is a finished voyage with every step tied to a transaction.
2. In the second panel connect a wallet, pick MV Quiet Tern II or III, and sign on to a free berth. Press "Advance one ship day" until the latch lights (demo vessels use 20-second ship days and a 3-day threshold).
3. Open your berth. The reserve shows as released. "Allotment home" moves the USD₮0 to your wallet.
4. Open the [chip page]({{LIVE_URL}}/#/chip), move the Chip Lab controls, and press "Ask X Layer" to compare with `step()`.
5. Open the [proof page]({{LIVE_URL}}/#/proof) and run the checks in your browser.

## How it works

```mermaid
flowchart LR
  O[Shipowner] -- locks 4 months + fare per berth --> C[Wage chest]
  K[Keeper or anyone] -- settle once per ship day --> C
  C -- step(state, inputs) --> F[Flare chip on X Layer]
  F -- outputs + new state --> C
  C -- daily wage --> B[Berth account of the sailor]
  C -- latch lit: whole reserve --> B
  C -- TapeSend notice --> H[Harbour mailbox]
  S[Sailor] -- signs articles, testifies --> C
  G[Gangway chip] -- sign-on allowed? --> C
```

```mermaid
stateDiagram-v2
  [*] --> Counting
  Counting --> Counting: wage paid, counter resets
  Counting --> Counting: day unpaid, counter + 1
  Counting --> Warned: half the threshold
  Warned --> Lit: threshold reached
  Counting --> Lit: testimony quorum or repatriation overdue
  Lit --> Lit: any input, the latch stays lit
```

The chest keeps the chip's state byte (the format has no call that stores state for a contract), pins the netlist hash, and runs a canary beat before it trusts any answer. If the chip ever drifted, the chest fails in favour of the crew after 30 ship days.

## The Flare chip

{{FLARE_NAND}} NAND gates and {{FLARE_LATCH}} latches. Inputs: TICK, PAID, ABOARD, TESTIMONY, REPAT and three threshold pins that pick 60, 45, 30, 21, 14, 7, 3 or 1 unpaid days. There is no code for anything above 60 days: a rule looser than the Convention's two months cannot be wired. Outputs: PAY_DAY, ACCRUE, ABANDONED, RELEASE, WARN, SURPLUS_OK. State is a six-bit saturating counter and the latch A.

The latch is the point. After it is set no input pattern clears it, and the exhaustive table checks that over all {{TRANSITIONS}} state and input pairs. The chip is larger than the first estimate of 120 to 260 gates because the threshold decoder and the saturating counter are written out in plain gates; the count is measured, not typed.

## TapeOut and X Layer, specifically

| Feature | What it does here | File |
|---|---|---|
| Circuits (NAND, LATCH) | Flare and Gangway decide the money | [src/chips](src/chips) |
| `step()` | The chest calls it each ship day with its stored state | [KedgelineBase.sol](contracts/src/KedgelineBase.sol) |
| Circuit NFTs and ERC-6551 containers | Each berth chip is the sailor's wage account | [KedgelineChest.sol](contracts/src/KedgelineChest.sol) |
| TapeSend (DeWebHub) | The chest sends the sailor a notice when wages are overdue and when the reserve is released | [KedgelineCrew.sol](contracts/src/KedgelineCrew.sol) |
| TapeKit | Gateway for the onchain copy | [docs/SDK_SURFACE.md](docs/SDK_SURFACE.md) |
| Not used, so not claimed | FabX, TapeCode | [docs/SDK_SURFACE.md](docs/SDK_SURFACE.md) |

## Proof

Every number comes from [docs/FACTS.json](docs/FACTS.json), written by `scripts/facts.ts`. CI fails if it is stale.

| Check | Result | Where |
|---|---|---|
| Flare against `step()` on X Layer | {{TRANSITIONS_MATCHED}} of {{TRANSITIONS}} match | [data/proof-transitions-{{PROOF_NET}}.json](data/proof-transitions-{{PROOF_NET}}.json) |
| Gangway against `eval()` on X Layer | {{GANGWAY_MATCHED}} of {{GANGWAY_INPUTS}} match | [data/proof-gangway-{{PROOF_NET}}.json](data/proof-gangway-{{PROOF_NET}}.json) |
| Independent reference (Python) | {{TRANSITIONS}} compared, {{XCHECK_MISMATCH}} mismatches | [scripts/crosscheck-reference.py](scripts/crosscheck-reference.py) |
| Real ITF cases replayed | {{CASES_REPLAYED}} of {{CASES_ROWS}} listed ({{CASES_SEAFARERS}} seafarers, {{CASES_OWED}} crew-months owed) | [data/replay.json](data/replay.json) |
| Share of owed crew-months inside four months of cover | {{CASES_COVERED}}% | same |
| Simulated voyages, both error directions | {{SIM_VOYAGES}} voyages, {{SIM_FALSE}} false lights, {{SIM_MISSED}} missed lights | [data/voyages-sim.json](data/voyages-sim.json) |
| Contract tests | 30 Foundry tests including fuzz and a fork run against X Layer | [contracts/test](contracts/test) |
| Mainnet voyage and refusals | {{EVIDENCE_LINE}} | [docs/EVIDENCE.md](docs/EVIDENCE.md) |

**Finding from the replay.** All {{CASES_REPLAYED}} replayed cases reach the 60-day threshold by counter alone, because the ITF list only holds ships owing two months or more; the smallest listed figure is two months. {{CASES_FULL}} of them owe four months or less, so the reserve would have covered every wage owed. {{CASES_NODATA}} listed rows have no months figure and one has no crew count; they are shown in the app and left out of the totals.

**What the simulation does and does not show.** It runs the compiled netlist over seeded voyages. The on-chain behaviour is covered by the exhaustive transition table and the recorded voyage, not by this simulation.

## Who it is for, how we reach them, who pays

- **Seafarers** on flag-of-convenience ships, and their families. Reached through manning agencies in India and the Philippines, cadet schools and ITF inspectors.
- **Shipowners and manning agents** pay. The contract takes {{FEE_PCT}}% of the reserve locked, never from crew money. The proposed commercial plan adds a per-berth-month service fee, which is not implemented yet.
- **Flag registries and unions** read the same public record and can distribute it to crews.

Why they pay and stay: the Convention already requires financial security for abandonment. A reserve that pays automatically is evidence for port state control, and crews prefer ships with a visible reserve. The cost model is in [docs/BUSINESS.md](docs/BUSINESS.md).

## Judging criteria map

| Criterion | Where to look |
|---|---|
| User Value and Commercial Potential | [docs/BUSINESS.md](docs/BUSINESS.md), [docs/PRACTITIONER.md](docs/PRACTITIONER.md), the cases page |
| Innovation | The Flare chip: a latch holds a legal state no party can reverse; the chip page |
| Ecosystem Integration | Circuits, `step()`, circuit NFT wage accounts, TapeSend notices, TapeKit: [docs/SDK_SURFACE.md](docs/SDK_SURFACE.md) |
| Product Readiness and User Experience | The voyage, fleet, berth, family and statement pages; wallet and layout tests in [e2e](e2e) |
| Demo Video | [docs/VIDEO_SCRIPT.md](docs/VIDEO_SCRIPT.md) |

## What is live, what is designed

| Item | State |
|---|---|
| Flare and Gangway circuits taped out on processor #212 | {{LIVE_CIRCUITS}} |
| Wage chest, reserve, sign-on, daily settle, release | {{LIVE_CHEST}} |
| Berth accounts and TapeSend notices | {{LIVE_CHEST}} |
| Keeper that settles each ship day | GitHub Actions workflow, needs the `KEEPER_PRIVATE_KEY` secret |
| DeWEB copy of the site | {{LIVE_SITE}} |
| Testimony quorum from several berths | Contract and tests live; the UI collects pasted signatures |
| Sailor wage statement | Page live; data is chest events |
| Flag registry integration, per-berth-month fee | Designed, not built |

## Safety and limits

- Demo scale: wages are 0.06 USD₮0 per berth per month so test funds stay small. The chip and the rules do not change with the amounts.
- The berth account has to be opened once (TapeOut charges 0.08 OKB), and each move out carries a 0.0013 OKB protocol fee. Wages themselves arrive free of fees. See [docs/FRICTION.md](docs/FRICTION.md).
- If USD₮0 ever freezes a sailor's address, the amount waits as pull credit in the chest.
- The chest has no owner, no pause and no upgrade path. The keys used here are test keys.
- Crew testimony is a human signal. The chest needs more than half of the berths aboard to agree.

## Disclosures

- An earlier concept of a wage reserve held in the berth was built by 0xkinno on another chain in November 2026. Everything in this repository is new code written during this event for X Layer and TapeOut.
- AI assistance: the code was written with an AI coding assistant working for 0xkinno, who is the only author and contributor of record.
- Data: ITF public abandonment list ({{CASES_RETRIEVED}}), ITF news release and paper, MLC text from the ILO. Quotes are in [data/sources.json](data/sources.json).

## Run it

```bash
npm ci
npm test
npm run facts -- --check
npx tsx scripts/check-copy.ts
(cd contracts && forge test)
```

Fork rehearsal and the browser tests:

```bash
anvil --fork-url https://rpc.xlayer.tech --auto-impersonate --port 8545 &
npx tsx scripts/deploy.ts --fork
npx tsx scripts/demo-voyage.ts --fork
(cd app && VITE_USE_FORK=1 npm run build)
```

## Repository map

`src/` chips and codec · `contracts/` Solidity and Foundry tests · `scripts/` deploy, proofs, keeper, facts · `app/` the web app · `api/` Vercel functions · `e2e/` Playwright tests · `data/` generated records · `docs/` design, findings, evidence.

Docs: [EVIDENCE](docs/EVIDENCE.md) · [PROOF](docs/PROOF.md) · [MILESTONES](MILESTONES.md) · [PROGRESS](PROGRESS.md) · [TASKS](TASKS.md) · [FRICTION](docs/FRICTION.md) · [BUSINESS](docs/BUSINESS.md) · [JUDGE](docs/JUDGE.md) · License MIT. Author: 0xkinno.
