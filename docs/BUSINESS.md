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

## Beside existing financial security (raised by Engr. Femi, 7 December 2026)

Kedgeline is a proposal to sit beside a ship's existing financial security, not to replace it, and nothing in this repository is integrated with an insurer, a P&I club or a flag administration. The questions he raised, and where each one stands:

| Question | Where it stands |
|---|---|
| Is it another obligation on top of existing security? | It would be unless the existing cover is reduced. The contract cannot decide that. An owner, a financial-security provider and the flag administration would have to agree that a locked reserve counts toward the security the ship must already hold. Not agreed with anyone. |
| Working capital tied up for the voyage | Real. Four months of wages plus the fare per berth are locked. The reserve returns on a normal sign-off. Whether owners accept that is the commercial test; no owner has been asked yet. |
| Is the money recoverable when a contract ends normally? | Yes in the contract: at the end of the term the crew member signs "paid in full" and that berth's reserve unlocks to the owner. Any arrears block it. Whether owners find that prompt enough is untested with a real owner. |
| A crew report that is disputed or sent in bad faith | A report counts only when more than half of the crew aboard sign it and silence counts for nothing. On a vessel with one sailor aboard, that one sailor is the majority. Intimidation of a crew is not something a contract can prevent. |
| Legal weight of wage security in a digital asset | Not established. USD₮0 is a stablecoin on X Layer; whether a flag administration would recognise it is a legal question this project has not tested. |
| Recognition by a flag administration | None. The Convention's four-month financial security for abandonment is the benchmark the reserve is sized to, which is why the reserve is four months. |

The practical next step would be a pilot where an owner locks the reserve for one or two berths alongside existing cover, with the flag state's port inspectors reading the public record. That needs a partner and is outside this submission.
