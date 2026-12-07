# TASKS

### Phase 0 · Setup and guards
- [x] Create repo `0xkinno/kedgeline` (private until submission if Kinnoski prefers), set identity, `.claude/settings.json`, `.githooks/commit-msg`, `core.hooksPath`, attribution workflow; first commit
- [x] `.gitignore` with `reference/`; clone references (Section 20) into `reference/`
- [x] Name collision check → `docs/NAME.md`
- [x] Copy public ITF data (`cases.csv`, `sources.json`) from Kinnoski's own earlier repo; re-fetch and re-date the ITF list if reachable; `tests/sources.test.ts` asserts each quoted figure

### Phase 1 · Rules, lanes, sponsor intel
- [x] `RULES_EXTRACT.md` from Section 1 (and the live page if reachable)
- [ ] `reference/LANE_MAP.md` + `reference/BEAT.md` from Section 3 (extend with any new entries found on X, the voting page, GitHub search "TapeOut X Layer") (open: LANE_MAP and BEAT notes live only in the author's gitignored notes, not in `reference/` here)
- [ ] `SPONSOR_INTEL.md`: TAP-02, TAP-10, TAP-12, TAP-16, TAP-18, TAP-21 read; TapeKit read; depth ladder (shallow: eval a combinational chip; deep: step a sequential chip in the money path, REF composition, containers as accounts, contract-sent TapeSend; newest: TAP-18 mandates, TAP-21 proof-verified reads, `beat()` on-chain state) (open: SPONSOR_INTEL.md lists the judged features but does not yet write up the TAP-18 and TAP-21 reads)

### Phase 2 · Probes (fork first)
- [x] Pre-register `FINDINGS.md` questions (Section 7), commit
- [ ] Run probes 1 to 9 on an anvil fork and read-only mainnet; record outputs in `PLATFORM_PROBE.md` (open: four probe scripts are in `scripts/probe`, not nine; their outputs are recorded in PLATFORM_PROBE.md only as chain facts)
- [x] Decide berth account path (createAccount vs opener) and `beat()` use from the results; write the decision in `DISCOVERY.md`

### Phase 3 · Chips
- [x] `src/core/tap02.ts` + tests against official TAP-02 vectors
- [x] `src/core/net.ts` + tests
- [x] Flare compiler + model; 32,768/32,768 local
- [x] Gangway compiler + model; 64/64 local
- [x] REF adder variant (only if pin order proven) or local incrementer, with the reason recorded
- [x] `crosscheck-reference.py` passes on both chips
- [x] Gate counts exported to FACTS

### Phase 4 · Contracts
- [x] `ITapeOut.sol`, `KedgelineChest.sol` with every function in 5.3
- [x] Unit tests (all refusal codes, all flows), fuzz conservation (≥ 1,024 runs)
- [x] Fork test with real TapeOut contracts end to end including TapeSend notices landing
- [x] Gas report per settle (1, 8, 24 berths)

### Phase 5 · Fork rehearsal
- [x] `scripts/deploy.ts --fork` full run; `demo-voyage.ts` and `refusals.ts` on the fork; all pass
- [x] Exhaustive prover against the fork's taped-out chips (32,768 + 64)

### Phase 6 · Mainnet (ASK KINNOSKI WITH THE EXACT PLAN AND COST, WAIT FOR GO)
- [x] Deploy (Section 10), verify source, write `deployments/xlayer.json`
- [x] Prove Flare 32,768/32,768 and Gangway 64/64 on mainnet at a pinned block
- [x] Register MV Coral Meridian (real scale) and MV Quiet Tern (demo scale), fund micro
- [x] Run the demo voyage to the light on mainnet; record every hash
- [x] Record each refusal as a mainnet reverted transaction with decoded error
- [x] Check notices in `DeWebHub.inboxAt` for each berth endpoint

### Phase 7 · Keeper and unattended run
- [ ] `keeper.yml` (every 10 min) + secret; first unattended settle recorded (open: the workflow and secret are set and one unattended run succeeded on 7 Dec 2026 08:24 UTC; no real-scale ship day has fallen due yet, so no settle is recorded)
- [x] `/api/status`, `/api/stats`, `/api/verify` on Vercel, measured only

### Phase 8 · Design and frontend
- [x] `DESIGN.md` (11.2) committed before UI code
- [x] Mark (kedge anchor whose crown is a chip) and wordmark SVG; favicon; 256x256 logo PNG for the form
- [x] Landing (11.3) with hero SVG (11.4) and signature motion
- [x] Square capsule navbar with Connect wallet + power-icon disconnect; EIP-6963 picker; OKX isolation; chain switch
- [x] `/voyage`, `/fleet`, `/berth`, `/family`, `/chip` (die view + Chip Lab + proof table), `/proof`, `/cases`, `/statement`, `/docs`
- [ ] Guided tour with render mode (open: the tour exists; a render-mode capture of it is not built)
- [x] Every number from FACTS or live chain; every claim with OBSERVED/REVIEW/NOT OBSERVED

### Phase 9 · Data and proof
- [x] `replay-cases.ts` → `data/replay.json` incl. the under-two-months finding
- [x] `voyages-sim.ts` both error directions
- [x] `facts.ts` → `docs/FACTS.json`; CI fails on mismatch

### Phase 10 · DeWEB (ASK BEFORE OPENING THE SITE CONTAINER)
- [x] `deweb-publish.ts`: putFile/appendChunk every file of the build, read back every byte, `DomainBinding.bind` (14.2.212.tape, live); opened via the TapeKit gateway in Chromium, page title and h1 render. Not checked: setFallback, and whether the page makes zero external requests

### Phase 11 · QA
- [x] Layout matrix (Section 14), English and Chinese, 9 viewports, 10 routes: 0 issues; axe recorded in data/axe-report.json (60 page runs, the last violation fixed)
- [x] Wallet E2E on fork; mainnet read-only smoke on live URL
- [x] `check-copy.ts` clean

### Phase 12 · Presentation
- [x] README (Section 12) with 2x2 screenshots from the deployed app
- [x] EVIDENCE, MILESTONES, PROGRESS, BUSINESS, PRACTITIONER updated 7 Dec 2026 (PROOF, FRICTION, JUDGE, SDK_SURFACE not re-read this round)
- [x] Video script and the 2:50 film, published at https://youtu.be/BDLUMyNJ6zA (a render-mode capture of the guided tour is not separate: the tour is shown in the film)
- [x] `SUBMISSION_GOOGLEFORM.md` mirroring every form field; elevator pitch = blurb
- [x] X thread draft for the project account (Kinnoski posts) (docs/X_THREAD.md)

### Phase 13 · Red team and freeze
- [x] Five judge-agent roles reviewed; findings and fixes logged in `REDTEAM_LOG.md` (the threshold decoder is not marked on the die: no per-cell role in the netlist export)
- [ ] Tag submitted commit; freeze deployments (open until submission)
