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
| Day-30 release threshold | Done on mainnet. The chip offers a 30-day threshold, and MV Harbour Dawn (vessel 6) is registered with it: 24-hour ship days, 30 unpaid days light the flare. The coral vessel keeps 60 days because the data we replayed starts at two months. The warning notice the chest already sends covers his first-missed-payday request. |
| Last wage payment, next payment date, cost of sending home | Done. "What am I owed?" shows the last paid time next to the unpaid days and the amount owed, "What happens next?" says when the next wage arrives, and the berth page states the cost of sending money home (about 0.0013 OKB per move plus gas, and 0.08 OKB once to open the crew account). |
| Family view controlled by the sailor | Partly. The berth page now has "Share a family link": the sailor picks balance, wage payments and allotments, and the link opens a read-only page showing only those. The chest is a public ledger, so this chooses what the page shows; it cannot hide the chain. Listed as a limit. |
| Fit with P&I and flag state security | Not integrated, and not claimed. [docs/BUSINESS.md](BUSINESS.md) now sets out how the reserve would sit beside existing security and what an owner, an insurer and a flag administration would each have to accept. |

| Date | Reviewer | How |
|---|---|---|
| 2026-12-07 | Engr. Femi, Second Engineer | Telegram message; screenshots kept |

## Wallet tests by three Able Seamen (7 December 2026)

Each tester used their own wallet on X Layer mainnet at https://kedgeline.vercel.app with 0.003 OKB for gas. Words are theirs, as sent. Ranks are as given. Sea-service years were not recorded for any of the three. Screenshots they sent are in [docs/screens/field](screens/field) with the browser tab bar cropped out.

| Tester | Address | Rank | Vessel and berth | Transactions on chain |
|---|---|---|---|---|
| 1 | `0xe98ACBD5d8F02A92A5492b5830BA83ffBB684E7f` | Able Seaman | MV Quiet Tern II, berth 2 | sign-on [0x2cf80309…](https://www.oklink.com/xlayer/tx/0x2cf803092d19f87af0ae4cfe33086f46f6ed49ec6bf200e3f80ec6cf7f01b908) block 77868622, settle [0x1a3f1df0…](https://www.oklink.com/xlayer/tx/0x1a3f1df008ea12fae924cfeb814bb7293aeac4dc445d1d91003a4cfe44a89c95) block 77868637 |
| 2 | `0xe4B713e3cF2E550147f9cc09d751f276E7B9A64e` | Able Seaman | MV Quiet Tern III, berth 1 | sign-on [0x502691b0…](https://www.oklink.com/xlayer/tx/0x502691b0064256b7b62789df96ef9673f96c2bd15d9ebb9f29702cceb096ea3b) block 77868445, settle [0xbc47a919…](https://www.oklink.com/xlayer/tx/0xbc47a91941f71077a795f3450c6b7a70dd4ea848ecfa045b193b8d326ca67c61) block 77868525 |
| 3 | `0x76213735015Af6f38ddbA4Bce62192AC7a32bEd6` | Able Seaman | MV Quiet Tern II, berth 1 | sign-on [0x99a9f2a0…](https://www.oklink.com/xlayer/tx/0x99a9f2a00161ccc02fbbf4d8b737b4441aa774fcf75fd282be7f4dcf27c4fd48) block 77868160, settle [0xc730bb59…](https://www.oklink.com/xlayer/tx/0xc730bb5940b137fa795da6aeab6510de7356cef0d92c77a920eafad87e43af13) block 77868211 |

The transactions were matched to the three addresses from the chest's event logs and each transaction's sender. Each tester's two transactions cost about 0.00005 OKB in total, from the 0.003 OKB sent. Nobody opened a berth account, so "Allotment home" was not tested, and no release was triggered. Tester 1 sent no screenshots.

**Tester 1.** The sign-on process is straightforward once the correct vessel and berth are selected. He would like the wallet prompt to explain more clearly what he is approving; the word "Articles" may not be obvious to someone unfamiliar with digital signing. No accidental tap was recorded for this session.
Trust: he would consider trusting it with one month's wages after seeing the reserve properly funded, daily payments confirmed and withdrawals working without complications.
> "What matters to me is knowing that the money I have worked for is protected, whether the owner is available or not."

**Tester 2.** The voyage progression makes the payment process easy to follow. He would like the difference between the running fund, the reserve and his actual earnings explained more clearly. The 20-second ship day is useful for demonstration, but the real-life payment schedule should be unmistakable.
Trust: willing to try it with one month's wages, provided the money remains accessible to him and the payment history can be independently checked.
> "A system like this should make it difficult for anyone to withhold a man's wages after he has done his work."

**Tester 3.** He paused at the wallet notification because it displayed "Unknown Signature Type". The app explained that he was signing the Articles and that nothing would be spent. After signing, the voyage recorded his berth, confirmed the transaction and showed the first daily wage payment, which gave him confidence the process was happening on chain.
Trust: he would consider putting one month's wages through it after confirming that released money can be withdrawn reliably and that the family can monitor payments without controlling his wallet.
> "I don't just want to see that my wages have been recorded. I want to know that they are there when I need them."

### What we did with it

| Finding | Status |
|---|---|
| "Articles" and "Unknown Signature Type" are unclear (testers 1 and 3) | Done. The sign-on message now says the Articles are the sign-on agreement (vessel, berth, wage, term), that the wallet may call it an Unknown Signature Type because it is a structured message and not a payment, and that nothing is spent. The wallet's own label comes from the deployed contract's typed-data name and cannot change. |
| Running fund, reserve and earnings are confused (tester 2) | Done. The voyage page has "What do reserve, running fund and earnings mean?" and states that a real ship day is 24 hours. |
| Real payment schedule must be unmistakable (tester 2) | Done in text. The demo vessels still run 20-second days; MV Coral Meridian runs 24-hour days settled by anyone each ship day, and MV Harbour Dawn runs 24-hour days with a 30-day threshold. |
| Withdrawal must work reliably (testers 1, 3) | Not shown by these sessions. "Allotment home" was proven on mainnet in the recorded voyage and the Flare release, but it needs the one-time 0.08 OKB to open the crew account, which the testers' wallets did not hold. Left for a follow-up test. |
| The family can monitor without controlling the wallet (tester 3) | Done as a read-only family link the sailor configures, with the limit that the ledger itself is public. |
| Payment history independently checkable (tester 2) | Already true: the statement page and the oklink links read from the chest's events. |

## Footage for the demo video

All files have the chat list or browser tab bar cropped out, so only the conversation or the app shows.

| File | Shows |
|---|---|
| [practitioner/femi-1.png](screens/practitioner/femi-1.png) to [femi-6.png](screens/practitioner/femi-6.png) | The questions sent to Engr. Femi and his six answers, in order |
| [field/wallet3-sign-articles.png](screens/field/wallet3-sign-articles.png) | Tester 3 asked to sign the Articles on MV Quiet Tern II |
| [field/wallet3-signed-on.png](screens/field/wallet3-signed-on.png) | The sign-on confirmed in block 77868160 |
| [field/wallet3-day-paid.png](screens/field/wallet3-day-paid.png) | The first day paid, 0.002 USD₮0, and the settle confirmed in block 77868211 |
| [field/wallet2-sign-tern3.png](screens/field/wallet2-sign-tern3.png) | Tester 2 asked to sign on to MV Quiet Tern III |
| [field/wallet2-signed-on.png](screens/field/wallet2-signed-on.png) | That sign-on confirmed in block 77868445 |
| [field/wallet2-settle-prompt.png](screens/field/wallet2-settle-prompt.png) | Tester 2's settle prompt with three ship days due |
