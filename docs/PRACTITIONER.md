# PRACTITIONER

Review by a serving seafarer: **received 7 December 2026** from Engr. Femi, Second Engineer, by Telegram message. His words are recorded below as he sent them (screenshots are kept for the demo video). The right-hand column says what we did with each point.

## What to ask Engr. Femi to look at (10 minutes)

Send him the live link and ask him to open it on the phone he uses at sea, on the weakest connection he has.

1. **The crew screen** (`/#/berth/2/0`, the berth page). Can he tell in five seconds how much is held for him, how many days he has gone unpaid and whether the latch is lit? What is missing that a rating would look for first?
2. **The words.** Is "testimony" the right word, and is "more than half of the berths aboard" a rule crews would trust? What would he call a day wage, an allotment and a berth?
3. **The money path.** Would a manning agent accept locking four months per berth before sign-on? What would make an owner refuse?
4. **The failure he has seen.** In his own words, what happened the last time pay stopped on a ship he knew? How long before anyone outside the ship acted? Which day would he have wanted the latch to light?
5. **Wallet reality.** Can a rating on board use a wallet app, or does the family on shore need the family view (`/#/family/2/0`)?
6. **One sentence** he is happy to have quoted, with his name or without it.

Record his answers verbatim below, with the date and how he gave them.

## Review log (his words, verbatim)

**1. The crew screen.** "Yes. The essential information is visible, and I can understand the purpose of the page without much explanation. I can see the reserve held for the crew member, the number of unpaid days, and whether the latch has been activated."
"What I would improve is the distinction between money that has been secured, money already released and money the crew member can actually withdraw. Those are three different things."
"I would also want to see the last successful wage payment, the amount currently outstanding, the next expected payment and the cost of sending money home. A rating should not have to interpret several figures to know whether he has been paid."
"The first screen should answer three questions immediately: What is my money? What am I owed? What happens next?"

**2. The words.** "I would reconsider the word 'testimony'. It sounds like a legal proceeding rather than something an ordinary crew member would naturally understand. I prefer 'crew report' or 'crew confirmation'."
"I would also be careful with 'more than half of the berths aboard'. ... I would express it as 'more than half of the crew currently aboard'."
"The counting rule must be clear, verifiable and protected against intimidation. A crew member's silence should never be treated as confirmation that everything is fine."
Terms: daily pay for day wage; keep "allotment" and explain it as the portion of earnings regularly sent to a nominated family member or dependent; keep "berth" for the shipboard position and use "crew account" or "crew wage account" for an individual's money.

**3. The money path.** "Knowing that a crew member's wages and repatriation provision are secured before sign-on is a considerable improvement on relying entirely on promises."
"However, I would not assume that every manning agent would be comfortable locking four months of funds per berth. ... The biggest question is whether Kedgeline can complement or replace an existing financial-security arrangement rather than simply becoming another financial obligation on top of it."
Owner concerns he lists: working capital tied up for the voyage; whether existing insurance or P&I already provides the security; a crew report that is disputed or submitted maliciously; prompt recovery of funds when a contract ends normally; the legal and operational implications of wage security in a digital asset and smart contract. "I would be more comfortable with a model recognised by the relevant flag administration and compatible with existing financial-security arrangements."

**4. The failure he has seen.** He chose not to tell a story about a particular ship without the facts. "The warning should begin with the first missed agreed payday. I would not be comfortable making a crew wait until the full two-month abandonment threshold before the system responds. I would favour a day-30 release threshold where the wage default remains unresolved, with earlier intervention where essential support or repatriation has failed."

**5. Wallet reality.** "I believe a rating can use a wallet application, but we should not build the system on the assumption that every sailor has the same level of digital literacy, access to connectivity or experience managing a wallet. ... I would therefore keep the sailor's own account as the foundation, but give the family on shore a meaningful way to follow the wages, payment history and allotments. ... I would want the sailor to control who can access that information. ... The system should also work reasonably well on an ordinary phone and a weak connection. That is a practical requirement, not a luxury."

**6. One sentence for quotation.** "A seafarer should not have to wait for a ship to be declared abandoned before the wages he has earned are protected." Engr. Femi (Second Engineer).

## What we did with it

| His point | Status |
|---|---|
| Three questions on the first screen | Done. The berth page opens with "What is my money?", "What am I owed?" and "What happens next?", and splits secured, in the crew account and ready to send home. |
| "Testimony" replaced by "crew report"; "crew aboard" instead of "berths aboard"; "daily pay"; "crew account" | Done in the app, README and docs. Contract and EIP-712 names are unchanged because the contracts are deployed. |
| Silence never counts as agreement | Already true in the chest: only signed reports count. Stated in the README. |
| Day-30 release threshold | The chip already offers a 30-day threshold (pins pick 60, 45, 30, 21, 14, 7, 3 or 1 days). The real-scale demo vessel uses 60 days because the data we replayed starts at two months. A 30-day vessel is a setting at registration, not a code change. His request for a first-missed-payday warning matches the warning notice the chest already sends. |
| Last wage payment, next payment date, cost of sending home | Partly. Unpaid days, amount owed and the next ship day are shown. The statement page lists every wage payment. A single "last paid" line and a send-home cost line are not built yet. |
| Family view controlled by the sailor | Not built. The family view is read-only and needs no keys, but the sailor cannot yet restrict who opens it. Listed as a limit. |
| Fit with P&I and flag state security | Not addressed by code. Listed as a limit in the README: Kedgeline is proposed as a complement to existing financial security, not a replacement. |

| Date | Reviewer | How |
|---|---|---|
| 2026-12-07 | Engr. Femi, Second Engineer | Telegram message; screenshots kept |
