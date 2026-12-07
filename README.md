<p align="center"><img src="app/public/mark.svg" width="76" alt="Kedgeline mark: a kedge anchor whose crown is a chip"></p>
<h1 align="center">Kedgeline</h1>
<p align="center"><b>Four months of crew wages, on board before a sailor signs on.<br>The Flare chip on X Layer releases them the day the ship is abandoned.</b></p>
<p align="center">[X Layer mainnet](https://www.oklink.com/xlayer) · <a href="https://kedgeline.vercel.app">Live app</a> · <a href="https://kedgeline.vercel.app/#/voyage">Watch a voyage</a> · <a href="https://kedgeline.vercel.app/#/proof">Check the proof</a> · <a href="https://youtu.be/BDLUMyNJ6zA">Demo video</a> · <a href="docs/EVIDENCE.md">Evidence</a> · MIT</p>
<p align="center"><img alt="Flare chip against step() on X Layer" src="https://img.shields.io/badge/Flare%20vs%20step()-32768%2F32768%20match-0E7C66"> <img alt="Real ITF cases replayed" src="https://img.shields.io/badge/ITF%20cases%20replayed-234-6B4CF6"> <img alt="Refusals recorded on mainnet" src="https://img.shields.io/badge/refusals%20on%20mainnet-17%2F17-FF5B1A"> <img alt="Foundry tests" src="https://img.shields.io/badge/foundry%20tests-30%20pass-17141F"></p>
<p align="center"><img src="docs/screens/landing.png" width="100%" alt="The Kedgeline landing page: a ship at anchor under a floating chip die, with cards for a berth, the wage ledger, the Flare readout, a harbour notice and the chip proof"></p>

---

## In one minute

A shipowner locks **four months of wages plus the fare home, per berth,** before anyone signs on. Wages then arrive every ship day in a berth account the sailor owns. A **Flare chip taped out on X Layer** counts the days nobody was paid. When the count reaches the abandonment rule, the chip lights a **latch that no input can clear**, and the whole reserve moves to the crew in the same transaction.

A sailor never needs OKB: sign-on and crew reports are signatures; anyone, including our relay, can submit them.

Three things make it different from a payment app with a timer:

1. **The chip makes the decision.** The wage chest contains no function that releases the reserve on its own say-so. It asks the chip, with the chip's stored state, every ship day. Delete the chip and nothing can release the money. The one other path is a drift guard that pays the crew if the chip ever stops answering as pinned. The chest has no owner, no pause and no upgrade path.
2. **A human stays in the loop.** The day counter is not the only way to light the latch. More than half of the crew aboard can send a crew report, and an overdue repatriation request lights it too. The mainnet record includes a release with the unpaid-day counter at zero ([`0xd443f8c4…33e393`](https://www.oklink.com/xlayer/tx/0xd443f8c442ebeafe621075aeed00ba6eaae3f8aeb05010f16a1eef5cd633e393)).
3. **Everything is checkable.** All 32,768 state and input pairs of the chip were compared with X Layer's own `step()`: 32,768 matched. 234 real abandonment cases from the ITF list were replayed through the chip, and 17 of 17 refusals were recorded as mainnet transactions with their decoded errors.

| | |
|---|---|
| Live app (no login) | https://kedgeline.vercel.app |
| Watch a voyage, then sign on yourself | https://kedgeline.vercel.app/#/voyage |
| Onchain copy of the site (DeWEB) | [`14.2.212.tape`](https://14-2-212.tapekit.org/), 29 files, 77 chunks, read back byte for byte |
| Demo video | [youtu.be/BDLUMyNJ6zA](https://youtu.be/BDLUMyNJ6zA), 2:50 |
| Wage chest, X Layer mainnet | [`0xa90bf4aee08d7faf98faac3e7c0eff5f720819b4`](https://www.oklink.com/xlayer/address/0xa90bf4aee08d7faf98faac3e7c0eff5f720819b4) · [exact match on Sourcify](https://repo.sourcify.dev/196/0xa90bf4aee08d7faf98faac3e7c0eff5f720819b4) |
| Crew module (delegatecall target) | [`0x2Ce57ee2301c5E269F8be9cB4Ab9e11B878c4fC5`](https://www.oklink.com/xlayer/address/0x2Ce57ee2301c5E269F8be9cB4Ab9e11B878c4fC5) |
| Chips on processor #212 | Flare circuit #9 ([`0x4fb5afe1…e6522a`](https://www.oklink.com/xlayer/tx/0x4fb5afe144caf17240ef498b80d9a33af3db63cb75b2bc14951c907fd8e6522a)) · Gangway circuit #8 ([`0x7993bdf8…3215b3`](https://www.oklink.com/xlayer/tx/0x7993bdf88bf8881acc77b1fdeb7feda9107d69ddc4067af8c61dc855ab3215b3)) · harbour circuit #10 · 12 berth chips |
| Server-side check, no keys | `curl https://kedgeline.vercel.app/api/status` |

---

## 中文简介

- **Kedgeline** 是面向船员的工资保障：船东在任何人签约上船之前，为每个铺位锁定四个月的工资和回家的旅费。
- 船舶被弃的当天，X Layer 上的 **Flare 芯片**（TapeOut 流片，296 个与非门加 7 个锁存器）点亮一个无人能再熄灭的锁闩，工资储备随即转入船员账户。
- 《海事劳工公约》规定连续两个月不发工资即为弃船，担保须覆盖最多四个月的工资和遣返。链上没有任何超过 60 天的编码，比公约更宽松的规则无法接线。
- 工资每个船日自动发到船员自己的账户。船员也可以提交“船员报告”，船员过半或遣返逾期同样会点亮锁闩。
- 水手无需持有 OKB：签约上船和船员报告都只是签名，任何人（包括我们的中继）都可以代为提交。
- 所有数据可自行核对：芯片的 32,768 种状态与输入组合已与 X Layer 上的 `step()` 逐一比对，全部一致。
- 应用与说明支持英文和中文，导航栏右上角可切换。

## Day 63 at anchor

A wiper signs on for a contract that says wages arrive monthly. In the second month they stop. The ship sits at anchor, the owner stops answering, and the crew buys food from what is left. *Sameer, in this README, is a composite drawn from cases on the ITF abandonment list; the method note is in [docs/MOMENT.md](docs/MOMENT.md).*

The Maritime Labour Convention already says what happens next: two months without pay is abandonment, and a financial security must cover **up to four months of wages and the trip home**. The rule exists. The wait is the problem.

| Fact | Value | Source |
|---|---|---|
| Seafarers abandoned in 2025 | 6,223 across 410 ships | [ITF](https://www.itfseafarers.org/en/news/seafarer-abandonment-crisis-thousands-left-behind-shippings-worst-year-record) |
| Wages owed in 2025 | USD 25,800,000 | same |
| Recovered and returned | USD 16,500,000 | same |
| One insurer took | 8 months to accept liability | [ITF paper to the IMO, LEG 105/4/3](https://www.itfglobal.org/sites/default/files/node/resources/files/2018%20LEG%20105-4-3%20-%20Implementation%20of%20the%20financial%20security%20requirement%20under%20MLC%2C%202006%2C%20as%20amended%2C%20for%20the...%20%28ITF%29.pdf) |
| Abandonment trigger | 2 months of unpaid wages | [MLC, Standard A2.5.2](https://faqmlc.ilo.org/en/knowledgebase-category/c25/c252b) |
| Security must cover | up to 4 months of wages | [MLC, Standard A2.5.2](https://faqmlc.ilo.org/en/knowledgebase-category/c25/c252d) |

Each quote is asserted by `tests/sources.test.ts` and re-checked against the live pages by `scripts/verify-sources.ts`.

**What changes with Kedgeline.** The reserve is locked before the sailor signs. Wages arrive daily, so a missed day is visible on day one, not in month two. On day 60 of unpaid wages the chip lights the latch and Sameer's berth account holds the money, with a notice sent by the contract itself. Nobody has to prove anything to an insurer first.

---

## Try it in two minutes

<table>
<tr>
<td width="50%"><img src="docs/screens/voyage.png" width="100%" alt="The voyage page: a recorded voyage as a timeline of mainnet transactions"></td>
<td width="50%"><img src="docs/screens/berth.png" width="100%" alt="A sailor's berth page: reserve on board, unpaid days and the action buttons"></td>
</tr>
<tr>
<td width="50%"><img src="docs/screens/chip.png" width="100%" alt="The Flare chip die with every gate drawn as a cell"></td>
<td width="50%"><img src="docs/screens/proof.png" width="100%" alt="The proof page: browser checks, the transaction list and the refusals"></td>
</tr>
</table>

1. Open the [voyage page](https://kedgeline.vercel.app/#/voyage). The first panel is a finished voyage, every step tied to a mainnet transaction.
2. In the second panel connect a wallet, pick MV Quiet Tern II or III, and sign on to a free berth. Press **Advance one ship day** until the latch lights. Demo vessels use 20-second ship days and a 3-day threshold.
3. Open your berth. The reserve shows as released. **Allotment home** moves the USD₮0 to your wallet.
4. Open the [chip page](https://kedgeline.vercel.app/#/chip), move the Chip Lab controls, and press **Ask X Layer**. The same inputs go through the chain's `step()` and the answer is compared with the local model.
5. Open the [proof page](https://kedgeline.vercel.app/#/proof) and run the checks in your browser: two-endpoint agreement, netlist hash, canary beat, solvency.

A guided tour (button in the navigation bar) walks through the same path.

---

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

**Three rules, each enforced by a chip or by the chest and proven on mainnet.**

1. **No reserve, no sign-on.** The Gangway chip (43 NAND) checks six conditions and refuses with a readable code.
2. **Wages arrive daily.** Each ship day the chest pays a berth its day wage from the running fund, straight to the account the sailor owns.
3. **The latch lights once.** At the threshold the whole reserve is released. A late payment afterwards changes nothing, and the owner can neither cure nor top up after the light.

```mermaid
stateDiagram-v2
  [*] --> Counting
  Counting --> Counting: wage paid, counter resets
  Counting --> Counting: day unpaid, counter + 1
  Counting --> Warned: half the threshold
  Warned --> Lit: threshold reached
  Counting --> Lit: crew report quorum or repatriation overdue
  Lit --> Lit: any input, the latch stays lit
```

The chest keeps the chip's state byte (the format has no call that stores state for a contract), pins the netlist hash, and runs a canary beat before it trusts any answer. If the chip ever stopped answering as pinned, the chest fails in favour of the crew after 30 ship days.

### The Flare chip

296 NAND gates and 7 latches. Inputs: TICK, PAID, ABOARD, TESTIMONY, REPAT and three threshold pins that pick 60, 45, 30, 21, 14, 7, 3 or 1 unpaid days. **There is no code for anything above 60 days: a rule looser than the Convention's two months cannot be wired.** Outputs: PAY_DAY, ACCRUE, ABANDONED, RELEASE, WARN, SURPLUS_OK. State is a six-bit saturating counter and latch A.

**What the chip guarantees, checked on all 32,768 state and input pairs** (the `/chip` page recomputes these in your browser, and every pair was matched against X Layer's `step()`): (1) once the latch is lit, no pair clears it; (2) RELEASE is high only on the beat the latch turns on; (3) with no crew report or repatriation input, the latch never lights before the chosen threshold; (4) no threshold code allows more than 60 days.

After the latch is set no input pattern clears it, and the exhaustive table checks that over all 32,768 state and input pairs. The gate count is measured from the compiled netlist, not typed: the threshold decoder and the saturating counter are written out in plain gates, which is why the chip is larger than the first estimate of 120 to 260.

### The human in the loop

A counter alone is a machine's opinion. Kedgeline lets the crew speak:

- **Crew report.** Each sailor signs an EIP-712 crew report. When more than half of the crew aboard have reported, the TESTIMONY pin goes high and the chip lights the latch even if the counter reads zero. The mainnet drill lit the flare at "testimony 2 of 3, unpaid days 0" and then refused a testimony from 1 of 3 berths ([`0xd443f8c4…33e393`](https://www.oklink.com/xlayer/tx/0xd443f8c442ebeafe621075aeed00ba6eaae3f8aeb05010f16a1eef5cd633e393)).
- **Repatriation.** A sailor can request the trip home and the owner can confirm it. If the request goes overdue, the REPAT pin lights the latch.
- **Sign-off.** At the end of the contract, or after a confirmed repatriation, the sailor signs "paid in full". Only then does that berth's share of the reserve unlock for the owner, and only if no wages are owed.

---

## TapeOut, used deeply

| TapeOut feature | What it does in Kedgeline | Where |
|---|---|---|
| Circuits with memory (NAND, LATCH) | Flare holds the legal fact in a latch; Gangway and berth chips are combinational | [src/chips](src/chips) |
| `step()` inside the money contract | The chest calls the chip every ship day with its stored state and acts on the outputs | [KedgelineBase.sol](contracts/src/KedgelineBase.sol) |
| Circuit NFTs as wage accounts | Each berth is a circuit NFT with its ERC-6551 container; the chest hands the NFT to the sailor at sign-on | [KedgelineChest.sol](contracts/src/KedgelineChest.sol) |
| TapeSend notices sent by the contract | The chest itself notifies the sailor when wages are overdue and when the reserve is released | [KedgelineCrew.sol](contracts/src/KedgelineCrew.sol) |
| DeWEB | A copy of the app stored on X Layer, read back byte for byte (Published) | [scripts/deweb-publish.ts](scripts/deweb-publish.ts) |
| TapeKit | Gateway for the onchain copy | [docs/SDK_SURFACE.md](docs/SDK_SURFACE.md) |
| Not used, so not claimed | FabX, TapeCode | [docs/SDK_SURFACE.md](docs/SDK_SURFACE.md) |

---

## Proof

Every number comes from [docs/FACTS.json](docs/FACTS.json), written by `scripts/facts.ts`. CI fails if it is stale.

| Check | Result | Where |
|---|---|---|
| Flare against `step()` on X Layer mainnet | **32,768 of 32,768** match | [data/proof-transitions-xlayer.json](data/proof-transitions-xlayer.json) |
| Gangway against `eval()` on X Layer mainnet | 64 of 64 match | [data/proof-gangway-xlayer.json](data/proof-gangway-xlayer.json) |
| Independent reference (Python) | 32,768 compared, 0 mismatches | [scripts/crosscheck-reference.py](scripts/crosscheck-reference.py) |
| Real ITF cases replayed | 234 of 246 listed (2,914 seafarers, 14,845 crew-months owed) | [data/replay.json](data/replay.json) |
| Owed crew-months inside four months of cover | 64.2% | same |
| Simulated voyages, both error directions | 20,000 voyages, 0 false lights, 0 missed lights | [data/voyages-sim.json](data/voyages-sim.json) |
| Contract tests | 30 Foundry tests including fuzz and a fork run against X Layer | [contracts/test](contracts/test) |
| Recorded voyage to the light | 9 transactions on mainnet, release at [`0xc48dbe42…58042b`](https://www.oklink.com/xlayer/tx/0xc48dbe42b77420ccac6fb890a5ab96bad8cc54fcfa304ce0cf173fcb7c58042b) | [docs/EVIDENCE.md](docs/EVIDENCE.md) |
| Refusals recorded on mainnet | 17 of 17, each with its decoded error | [data/refusals-xlayer.json](data/refusals-xlayer.json) |
| One mainnet allotment home | The berth account was opened (0.08 OKB set by TapeOut) and 0.256 USD₮0 moved to the crew wallet: open [`0xd8361bf8…9e31a9`](https://www.oklink.com/xlayer/tx/0xd8361bf841c2aafd6fae556d8fa5d7eecfe95f7cda177c83ccc8adc96a9e31a9), transfer [`0x52addb2b…dc0cb4`](https://www.oklink.com/xlayer/tx/0x52addb2b1901ade5f72609f925ee566c86c1214a8ddd5eee15539d4389dc0cb4) | [data/allotment-xlayer.json](data/allotment-xlayer.json) |
| Gasless sign-on and crew report on mainnet | A new wallet with 0 OKB signed on and sent a crew report; the relay paid: sign-on [`0x28da8d2e…849723`](https://www.oklink.com/xlayer/tx/0x28da8d2eaae5eb406d1028178a85bf47b06d579b5c5aa7e7b56661b209849723), crew report [`0x6162bff3…41da07`](https://www.oklink.com/xlayer/tx/0x6162bff356349cc2b78bc5c9870a7538b46a6aa1d7aaf8a3a6c83c360f41da07) | [data/relay-xlayer.json](data/relay-xlayer.json) |
| Wallet and layout tests | Fork wallet run; 9 viewports across every route | [e2e](e2e) |

**Finding from the replay.** All 234 replayed cases reach the 60-day threshold by counter alone, because the ITF list only holds ships owing two months or more; the smallest listed figure is two months. 115 of them owe four months or less, so the reserve would have covered every wage owed. 11 listed rows have no months figure and one has no crew count; they are shown in the app and left out of the totals. The list does not record cases below two months, so the human path (crew report, repatriation) is tested on chain rather than claimed from this data.

**What the simulation does and does not show.** It runs the compiled netlist over seeded voyages. The on-chain behaviour is covered by the exhaustive transition table and the recorded voyage, not by this simulation.

### Check it without trusting us

```bash
curl https://kedgeline.vercel.app/api/status          # six checks read from X Layer, two endpoints
cast call 0xa90bf4aee08d7faf98faac3e7c0eff5f720819b4 "vesselCount()(uint256)" --rpc-url https://rpc.xlayer.tech
npx tsx scripts/prove-transitions.ts --live --batch=16 --rpc=https://xlayer.drpc.org   # all 32,768 pairs against step()
```

---

## Who it is for, and who pays

- **Seafarers** on flag-of-convenience ships, and their families. Reached through manning agencies in India and the Philippines, cadet schools and ITF inspectors.
- **Shipowners and manning agents** pay. The contract takes 0.50% of the reserve locked, never from crew money. The proposed commercial plan adds a per-berth-month service fee, which is not implemented yet.
- **Flag registries and unions** read the same public record and can distribute it to crews.

The Convention already requires financial security for abandonment. A reserve that pays automatically is evidence for port state control, and crews prefer ships with a visible reserve. The cost model is in [docs/BUSINESS.md](docs/BUSINESS.md); the practitioner review plan is in [docs/PRACTITIONER.md](docs/PRACTITIONER.md).

## Seafarers read it and used it

> "A seafarer should not have to wait for a ship to be declared abandoned before the wages he has earned are protected."
> Engr. Femi, Second Engineer

**A serving Second Engineer reviewed it.** Engr. Femi found the crew screen clear and asked for changes. They are in the app: the first screen answers "What is my money? What am I owed? What happens next?" with the last wage paid and the cost of sending money home; "testimony" became "crew report"; the quorum reads "more than half of the crew aboard"; the sailor can share a family link that shows only the figures they choose; and MV Harbour Dawn is registered on mainnet with the 30-day release threshold he asked for.

**Three Able Seamen signed on with their own wallets on mainnet** and each settled a ship day. Two said "Articles" and the wallet's "Unknown Signature Type" label were unclear, so the sign-on step now explains both, and a plain note on the voyage page separates reserve, running fund and earnings. Each said they would consider trusting one month's wages after seeing withdrawals work, which no tester has yet tried because opening a crew account costs 0.08 OKB. The three transaction pairs, their words and what we changed are in [docs/PRACTITIONER.md](docs/PRACTITIONER.md).

**Seafarers outside the team who hold a berth chip: 3** (read from the chest, team wallets listed in [data/team-wallets.json](data/team-wallets.json)).

Still open, raised by the same people: the family link chooses what a page shows and cannot hide a public ledger, and Kedgeline is not integrated with P&I cover or recognised by a flag administration ([docs/BUSINESS.md](docs/BUSINESS.md)).

## Judging criteria map

| Criterion | Where to look |
|---|---|
| User Value and Commercial Potential | Sourced data above, [docs/BUSINESS.md](docs/BUSINESS.md), [docs/PRACTITIONER.md](docs/PRACTITIONER.md), the cases page |
| Innovation | A latch that holds a legal fact no party can reverse; the chip page |
| Ecosystem Integration | Every seafarer who signs on leaves owning a TapeOut chip: 3 outside the team so far. Circuits with memory, `step()` in the money contract, circuit NFT wage accounts, contract-sent TapeSend notices, DeWEB. The gasless relay and the allotment home transfers are on mainnet with hashes in [docs/EVIDENCE.md](docs/EVIDENCE.md) |
| Product Readiness and User Experience | Voyage, fleet, berth, family and statement pages; wallet and layout tests in [e2e](e2e); live checks at `/api/status` |
| Demo Video | [Watch on YouTube](https://youtu.be/BDLUMyNJ6zA) (2:50), script in [docs/VIDEO_SCRIPT.md](docs/VIDEO_SCRIPT.md) |

## What is live, what is designed

| Item | State |
|---|---|
| Flare and Gangway circuits taped out on processor #212 | Live on X Layer mainnet |
| Wage chest, reserve, sign-on, daily settle, release | Live on X Layer mainnet (6 vessels, 12 berths) |
| Berth accounts and TapeSend notices | Live on X Layer mainnet |
| Gasless crew relay | `api/relay.ts` is deployed; the mainnet sign-on and crew report above were sent through the same handler with the relayer wallet, from a sailor wallet holding 0 OKB. The relayer key is set as a Vercel variable and `/api/status` reports the relay as configured (checked 7 Dec 2026 17:49 UTC); if the relay is ever off or at its cap, the app falls back to sending from the sailor's wallet. Caps: 3 per address per day, 30 per day overall. Per-address counters are kept in memory unless a Redis-compatible store is attached, so the chain-derived global cap is the hard limit. | 
| Keeper that settles each ship day | Workflow ready and the secret is set. The scheduled workflow has run unattended on GitHub Actions; no ship day on a real-scale vessel has fallen due yet, so no settle by the keeper is recorded. Anyone can call `settle`. |
| DeWEB copy of the site | Published |
| Crew report quorum from several crew | Contract, tests and a mainnet drill live; the UI collects pasted signatures |
| Sailor wage statement | Page live; data is chest events |
| Flag registry integration, per-berth-month fee | Designed, not built |
| Next tape-out | Compose Flare from shared counter and comparator cells (REF) instead of one flat netlist; our own processor is deferred because the factory fee is priced in BEM ([docs/FRICTION.md](docs/FRICTION.md)) |

## Safety and limits

- Demo scale: wages are 0.06 USD₮0 per berth per month (0.252 USD₮0 reserve per berth) so test funds stay small. The chip and the rules do not change with the amounts.
- A berth account has to be opened once (TapeOut charges 0.08 OKB), and each move out carries a 0.0013 OKB protocol fee. Wages themselves arrive free of fees. See [docs/FRICTION.md](docs/FRICTION.md).
- If USD₮0 ever freezes a sailor's address, the amount waits as pull credit in the chest.
- The chest has no owner, no pause and no upgrade path. The keys used here are test keys.
- The family link chooses what a page shows; the chest is a public ledger, so it cannot hide the chain. Raised by Engr. Femi and tester 3.
- Existing financial security (P&I, flag rules) is not integrated. Kedgeline is proposed as a complement to it.
- A crew report is a human signal. The chest needs more than half of the crew aboard to report, and silence never counts as agreement.

## Disclosures

- An earlier concept of a wage reserve held in the berth was built by 0xkinno on another chain in November 2026. Everything in this repository is new code written during this event for X Layer and TapeOut.
- AI assistance: the code was written with an AI coding assistant working for 0xkinno, who is the only author and contributor of record.
- Data: ITF public abandonment list (2026-12-06), ITF news release and paper, MLC text from the ILO. Quotes are in [data/sources.json](data/sources.json).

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

`src/` chips and codec · `contracts/` Solidity and Foundry tests · `scripts/` deploy, proofs, keeper, facts, DeWEB publish · `app/` the web app · `api/` Vercel functions · `e2e/` Playwright tests · `data/` generated records · `docs/` design, findings, evidence.

Docs: [EVIDENCE](docs/EVIDENCE.md) · [PROOF](docs/PROOF.md) · [MILESTONES](MILESTONES.md) · [PROGRESS](PROGRESS.md) · [TASKS](TASKS.md) · [FRICTION](docs/FRICTION.md) · [BUSINESS](docs/BUSINESS.md) · [JUDGE](docs/JUDGE.md) · License MIT. Author: 0xkinno.
