# FINDINGS

Questions written before the build, with the answer observed on an anvil fork of X Layer mainnet (processor #212, factory `0x1f09…0761`). Each answer is marked OBSERVED when a script or probe produced it.

| # | Question | Answer | Status |
|---|---|---|---|
| 1 | Can a berth container be created for gas only and then used by its holder? | `createAccount` with the account implementation works, but `execute` reverts `NotPaid()` until `Opener.open` has been paid (0.08 OKB). | OBSERVED, `scripts/probe/p1-containers.ts` |
| 2 | Does a berth account charge to move funds? | After opening, `execute` reverts `ProtocolFeeTooLow(sent, 0.0013 OKB)` unless that fee is sent with the call. | OBSERVED, `scripts/probe/p4-allotment.ts` |
| 3 | Can a contract holding a circuit with an opened container call `DeWebHub.send` with a public payload? | Yes. The chest sends notices and the inbox shows them. | OBSERVED, forge fork test and `data/voyage-tern1-fork.json` |
| 4 | Does `beat()` keep state for a contract caller? | No state is kept for the caller, so the chest stores the chip state byte and calls `step()`. | OBSERVED, `scripts/probe/p2-money-and-state.ts` |
| 5 | Which processors work with TapeSend? | Only processors the hub accepts (index 386 or lower, per the TapeSend spec). Processor #212 qualifies and sent notices. | REVIEW for the cut-off, OBSERVED for #212 |
| 6 | Can we create our own processor cheaply? | The factory charges a BEM-denominated fee, so all chips are taped out on processor #212 instead. | OBSERVED, [FRICTION.md](FRICTION.md) |
| 7 | Does USD₮0 allow transfers into a not-yet-deployed account? | Yes. Wages land at the deterministic address and wait there. | OBSERVED |
| 8 | Does the Flare chip match `step()` over its whole state space? | 32,768 of 32,768. | OBSERVED, `data/proof-transitions-fork.json` |
| 9 | How big is Flare? | 296 NAND and 7 latches, larger than the 120 to 260 estimate. | OBSERVED, `docs/FACTS.json` |
