# Progress

Updated 2026-12-07. Every row below was checked by running it; the commands are in `docs/EVIDENCE.md`.

| Area | State | Check |
|---|---|---|
| Wage chest on X Layer mainnet | Deployed, source verified (exact match) | `deployments/xlayer.json`, Sourcify |
| Flare chip against `step()` | 32,768 of 32,768 match on mainnet | `data/proof-transitions-xlayer.json` |
| Gangway chip against `eval()` | 64 of 64 match on mainnet | `data/proof-gangway-xlayer.json` |
| Recorded voyage to the light | 9 transactions on mainnet, 2 TapeSend notices per berth | `data/voyage-tern1-xlayer.json` |
| Refusal drill | 17 of 17 recorded on mainnet | `data/refusals-xlayer.json` |
| Web app | Live on Vercel, `/api/status` reports mainnet checks passing | layout matrix 9 viewports, 7 routes, 0 issues |
| Wallet end to end | Passes on a fork: sign-on, latch, allotment, statement, disconnect | `e2e/wallet.cjs` |

## Amounts

Wages are at demo scale: 0.06 USD₮0 per berth per month. The deployment was funded with 14 USDT bridged from BNB Chain, split between OKB for TapeOut fees and USD₮0 for reserves.

## Open items that need the owner

- `KEEPER_PRIVATE_KEY` as a GitHub secret to start `keeper.yml`.
- A decision on the 0.08 OKB site container and DeWEB publishing.
- X account, Telegram, logo and voting registration, practitioner review, demo video, OKX Wallet manual pass, Google Form submission.

## 7 Dec 2026
- Bridged 8 USDT from BNB Chain to X Layer (0.1022 OKB received) and published the site to DeWEB: 29 files, 75 chunks, read back identical, bound as 14.2.212.tape, gateway https://14-2-212.tapekit.org/ renders the app. Publish cost 0.0062 OKB plus the 0.08 OKB container.
- Engr. Femi's review recorded verbatim in docs/PRACTITIONER.md. Crew screen now opens with three questions, "testimony" reads "crew report" in the UI and docs, "berths aboard" reads "crew aboard".
- Three tester wallets funded with 0.003 OKB each for gas.
- Layout matrix (9 viewports, 10 routes): 0 issues.
- Tester round: three Able Seamen signed on and settled on mainnet with their own wallets (six transactions, matched to their addresses from the chest logs). Words, hashes and findings in docs/PRACTITIONER.md; screenshots cropped into docs/screens/field and docs/screens/practitioner for the video.
- Responses: berth page shows the last wage paid and the cost of sending money home; family link the sailor configures; sign-on message explains the Articles and the wallet's Unknown Signature Type label; voyage page explains reserve, running fund and earnings.
- MV Harbour Dawn (vessel 6) registered on mainnet with a 30-day threshold, 1 berth, reserve 0.252 and running fund 0.008 USD₮0. Deploy resume hit a stale-nonce failure on the public RPC and an id read from a stale nextId; both fixed in scripts (write retries, tape id from the mint event). Site republished to DeWEB (76 chunks).
- Not done: P&I and flag-state integration (needs a partner; written up in docs/BUSINESS.md), withdrawal by a tester (needs 0.08 OKB to open a crew account), axe check, keeper settling of the 30-day vessel.
