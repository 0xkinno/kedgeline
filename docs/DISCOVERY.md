# DISCOVERY

Decisions taken from the probes.

1. **Berth account path.** Wages are paid to the deterministic container address of the berth chip. The chest hands the chip to the sailor at sign-on, so the sailor controls the account. Moving funds out needs the container opened once (0.08 OKB, TapeOut's fee) and a 0.0013 OKB fee per `execute`. The app says so next to the button.
2. **State.** `beat()` does not keep state for a contract, so the chest keeps the Flare state byte and passes it to `step()` each ship day.
3. **Processor.** Processor #212 is hub compatible and needs no BEM fee, so Flare, Gangway, harbour and berth chips are all taped out there. The processor address and circuit ids are the submission values.
4. **REF adder.** The format allows a REF to a shared adder. The counter is a plain incrementer in local gates; one fewer circuit to trust.
5. **Failure direction.** If the chip drifts (netlist hash or canary mismatch), the chest freezes settling and releases to the crew after 30 ship days.
