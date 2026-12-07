# JUDGE

A two-minute path for a judge.

1. Open the live app. The first screen shows the proof strip from `docs/FACTS.json`.
2. Voyage page: the recorded voyage with transactions. Then connect a wallet, sign on to MV Quiet Tern II or III, and press "Advance one ship day" until the latch lights.
3. Berth page: the reserve shows as released. "Allotment home" moves the USD₮0 to your wallet (a one-time 0.08 OKB container fee and a 0.0013 OKB protocol fee apply, shown on the page).
4. Chip page: "Ask X Layer" runs the same beat through `step()` and shows a match.
5. Proof page: run the checks in the browser. The same checks run at `/api/verify`.

Demo vessels use 20-second ship days and a 3-day threshold; MV Coral Meridian runs at real scale (24-hour days, 60-day threshold). A lit vessel stays lit, so the voyage page picks the next vessel with a free berth.
