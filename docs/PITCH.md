# PITCH (Demo Day)

Film: https://youtu.be/BDLUMyNJ6zA (2:50)

Numbers come from [FACTS.json](FACTS.json). Every claim below is OBSERVED unless marked REVIEW.

## 20-second hook

"A ship is abandoned. The crew is owed four months and has no way home. The law already says what should happen, and an insurer in one ITF paper took eight months to accept liability. Kedgeline locks four months of wages before anyone signs on, and a chip on X Layer, not a person, decides when they are released."

## 60-second live moment

1. Open the chip page. Move unpaid days to 60. The latch lights and no input clears it. (OBSERVED, 32,768 of 32,768 state and input pairs match X Layer's `step()`.)
2. Open the voyage page. Show the recorded mainnet voyage: reserve locked, sign-on, days missed, the warning notice, the latch, the release.
3. Sign on from a wallet with no OKB: the relay sends it, the chest checks the signature. (OBSERVED, mainnet hashes in [EVIDENCE.md](EVIDENCE.md).)
4. Open the berth page: the reserve is in the sailor's account and "Allotment home" moves it to their wallet. (OBSERVED, one mainnet allotment.)

## 30 seconds of proof

- 296 NAND gates and 7 latches, taped out on processor #212, checked against the chain over all 32,768 pairs.
- 234 real ITF abandonment cases replayed through the chip; 20,000 simulated voyages with 0 false lights and 0 missed lights.
- Mainnet refusals recorded with decoded errors; keeper workflow ready; a serving Second Engineer and three Able Seamen used it and their words are in [PRACTITIONER.md](PRACTITIONER.md).
- People outside the team who hold a berth chip, counted from chain: see `/proof`.

## Q&A bank

**Why a chip and not Solidity?** The rule is one fact: after two months unpaid, the crew is abandoned, and nobody can undo that. A latch holds that fact in hardware terms: once lit, no input clears it. We checked that over every state and input pair. In Solidity the same rule is a function an upgrade or an admin can change. Here the chest asks the chip with the chip's stored state, and the chest has no function that releases the reserve on its own say-so.

**What if the crew lie?** One report is not enough. More than half of the crew aboard must sign the same report, and each signature is bound to a berth the signer holds. So one sailor alone cannot light the latch on a ship with several crew aboard. REVIEW: collusion of a majority of the crew is possible and is the cost of letting the crew speak at all; the day counter and the repatriation path do not depend on it.

**What if the factory changes the chip?** The chest pins the netlist hash and checks it on every use. If the chip drifts, the chest refuses to use it and the reserve is released only through the drift rule after 30 ship days. The proof page re-reads the netlist and compares the hash in your browser.

**Who pays?** The shipowner or manning agent: 0.5% of the reserve locked, plus a per-berth-month service fee in the commercial plan (designed, not built). Seafarers pay nothing, including the notices. [BUSINESS.md](BUSINESS.md) has the cost model against P&I cover.

**How do you reach crews?** Through the people who already carry the relationship: manning agents, unions, flag registries and maritime schools. The family link and the statement page need no wallet. REVIEW: no manning agent has committed yet.

**Why X Layer?** The chip, the container accounts and the notices are TapeOut and DeWEB features that live on X Layer. The wage chest asks the chip from inside its own transaction, which is only possible where the chip is a contract. Fees are small enough that a sailor's signature can be sent for free by a relay.
