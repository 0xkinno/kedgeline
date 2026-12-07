# PROOF

Generated figures are in [FACTS.json](FACTS.json). Raw records are in `data/`.

| Check | Result | Network | File |
|---|---|---|---|
| Flare against `step()` | 32,768 of 32,768 | mainnet fork (re-run on mainnet after deployment) | `data/proof-transitions-fork.json` |
| Gangway against `eval()` | 64 of 64 | mainnet fork | `data/proof-gangway-fork.json` |
| Reference cross-check | 0 mismatches | local | `data/crosscheck-reference.json` |
| Real cases | see FACTS | public data | `data/replay.json` |
| Simulated voyages | 0 false and 0 missed lights in 20,000 | local netlist | `data/voyages-sim.json` |

Rows marked fork become mainnet rows when `scripts/prove-transitions.ts --live` runs; the file name changes to `-xlayer`.
