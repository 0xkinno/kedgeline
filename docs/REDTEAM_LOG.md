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
