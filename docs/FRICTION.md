# FRICTION

For the TapeOut team: things that cost time, with the exact evidence.

1. **Own processor needs BEM.** `createCPU` charges a fee that needs BEM tokens, so a new team cannot create a processor with OKB alone. We used processor #212.
2. **Container `execute` reverts `NotPaid()` until `Opener.open` is paid.** Funds sent to the deterministic address are held, but the holder cannot move them out of an unopened container, even though `createAccount` succeeds. Evidence: `scripts/probe/p1-containers.ts`.
3. **Every `execute` needs a protocol fee.** After opening, `execute` reverts `ProtocolFeeTooLow(0, 1300000000000000)` without `msg.value`. The custom error is not named in the ABI the app can read; we decode the selector `0xafd49700`. Evidence: `scripts/probe/p4-allotment.ts`.
4. **No `beat()` state for contracts.** A contract cannot use `beat()` as stored state. We store the state byte in the chest.
5. **Hub code hash pin.** Only processors the hub's code hash accepts (index 386 or lower) can send TapeSend notices.
6. **Public RPC limits.** `getLogs` ranges are limited, so the statement page reads in 9,000-block chunks.
