# REDTEAM_LOG

Attacks tried against the contract and the app, each with its result. Refusals are transactions in `data/refusals-*.json` and tests in `contracts/test`.

| Attack | Result |
|---|---|
| Sign on without a locked reserve | `SignOnRefused(1)` |
| Sign on with different terms | `SignOnRefused(2)` |
| Sign on signed by the wrong key | `SignOnRefused(6)` |
| Take a berth already taken | `SignOnRefused(4)` |
| Testimony from one of three berths | `TestimonyQuorum(1, 2)` |
| Register a 90-day rule | `BadThreshold(8)` |
| Release on drift when the chip has not drifted | `NotDrifted()` |
| Light on repatriation with nothing overdue | `RepatNotPending()` |
| Withdraw surplus after the light | `SurplusForbidden()` |
| Cure by funding wages after the light | `Abandoned()` |
| Lock more reserve after the light | `Abandoned()` |
| Settle after the light | Latch stays lit |
| Reentrancy on claim and payout | Guarded; fuzz and flow tests |
| Frozen token address | Pull credit path tested |
| Wrong network in the app | The connect flow switches chain; actions are disabled until it matches |
| Rejected wallet signature | Clear message, nothing sent (`e2e/wallet.cjs`) |

## Judge-role review rounds (7 Dec 2026)

Five reviews of the submission as it stood, each as a different reader. Each lists what was found and what was done. "Strongest other entry" means the best-documented chip-school style README among the reference repositories; the comparison is on structure and evidence, not on idea.

| Role | Finding | Action |
|---|---|---|
| Rubric scorer | The five criteria are each answered in the README map, but Ecosystem Integration leaned on counts instead of showing the use. | The map now points to the relay transactions, the allotment home transactions and the container accounts, each with a hash. |
| Ten-minute judge | The first screen explained the chip but not who pays. The gasless option fails quietly where the relay has no key. | A "who pays" row is in the README and the pitch. The app falls back to self-send and says so; the production relay switch is listed as an owner action. |
| TapeOut maintainer | The die view showed gates but not which cells hold state. | Counter latches are now ringed in brass with a legend and a Chinese string. The threshold decoder is not marked: the netlist export carries no per-cell role, and guessing one would be wrong. NOT DONE, reason stated. |
| Verifier | Relay evidence came from an in-process run, not the production endpoint. | EVIDENCE labels it as such (OBSERVED on chain, REVIEW for the endpoint). The two transaction hashes are checkable on the explorer. |
| Skeptic | Daily relay caps live in memory unless a KV store is attached, so a cold start resets them. | Stated in the README relay row as a limit. The chest, not the relay, enforces who may sign, so a reset costs the relayer gas, not the crew funds. |

Comparison with the strongest other entry: it has a longer README and a deeper prose treatment of the build. This one has more on-chain evidence per claim (every row in the proof tables resolves to a transaction or a block-pinned read), a browser-side re-verification page, and two languages. The gap left is a die view with every functional block labelled. Round 2 re-ran the accessibility scan (axe, 60 page runs across English and Chinese at three widths): one contrast violation on a dark table header, fixed; the last run is recorded in `data/axe-report.json`.
