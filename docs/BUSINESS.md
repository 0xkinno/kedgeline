# BUSINESS

**Who pays.** Shipowners and manning agencies. The contract takes 0.50% of the reserve locked (`feeBps = 50`), taken from the owner when locking, never from crew money. The proposed commercial plan adds a per-berth-month service fee for monitoring and statements; it is not implemented.

**Why they pay and stay.** The Maritime Labour Convention already requires financial security for abandonment. A reserve that pays automatically is evidence for port state control, and crews prefer ships with a visible reserve, which helps recruitment.

**Reach.** Manning agencies in India and the Philippines, seafarer groups and cadet schools, ITF inspectors. Flag registries and unions are channel partners.

**Cost to run (measured on the fork voyage, `data/voyage-tern1-fork.json`).** One `settle` per vessel per ship day. A settle for a two-berth vessel used about 1.6 million gas (1,532,148 to 1,865,489 across the recorded days, including TapeSend notices on warning and release). At the 0.02 gwei gas price read from X Layer on 2026-12-07 that is about 0.000032 OKB per settle. One call settles every berth on the vessel, so cost grows with berths aboard, not with the number of calls.

| Berths on one vessel | Settles per day | Gas per day (scaled from the measured two-berth settle, a rough bound) |
|---|---|---|
| 2 | 1 | about 1.6 million |
| 10 | 1 | about 8 million, under the block gas limit |
| 100 | 1 or more | split across calls with `maxDays` and per-vessel calls |

**Fee check.** On a real-scale berth of 4 months at 700 USD plus a 150 USD fare, the 0.50% fee is 14.75 USD per berth for the term. Demo scale uses 0.30 USD₮0 a month.
