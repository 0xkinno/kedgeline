# PROOF_PLAN

All numbers are written by scripts into `docs/FACTS.json`.

1. Exhaustive: every Flare state and input (32,768) against `step()` on X Layer: `scripts/prove-transitions.ts`.
2. Gangway: all 64 inputs against `eval()`: `scripts/prove-gangway.ts`.
3. Independent reference implementation in Python: `scripts/crosscheck-reference.py`.
4. Real cases: every ITF case with figures replayed through the netlist: `scripts/replay-cases.ts`.
5. Both error directions over seeded voyages: `scripts/voyages-sim.ts`.
6. Sourced quotes: `tests/sources.test.ts`, `scripts/verify-sources.ts`.
7. Contract tests including a fork run: `contracts/test`.
8. Voyage and refusals as transactions: `scripts/demo-voyage.ts`, `scripts/refusals.ts`.
