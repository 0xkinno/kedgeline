# MOMENT

Sources quoted word for word, retrieved 2026-12-06. Each quote is checked by `scripts/verify-sources.ts` and asserted in `tests/sources.test.ts`.

- ITF news release: "with 6,223 seafarers abandoned across 410 ships"; "seafarers were owed a total of USD25.8 million in 2025 as a consequence of the abandonments"; "the ITF has recovered and returned USD16.5 million to seafarers". https://www.itfseafarers.org/en/news/seafarer-abandonment-crisis-thousands-left-behind-shippings-worst-year-record
- ITF paper to the IMO Legal Committee (LEG 105/4/3): "it took eight months for the insurer to accept liability and pay the seafarers".
- ILO MLC FAQ on Standard A2.5.2: "including failure to pay contractual wages for a period of at least two months" and "limited to four months of any such outstanding wages and four months of any such outstanding entitlements".

**The person.** The wiper in the README is a composite drawn from cases on the ITF abandonment list. Method: the typical listed case owes two to six months, involves a crew of ten to twenty on a flag-of-convenience ship, and sits in port or at anchor for months. The composite carries no real person's name or story.

The ITF list itself is re-fetched by `scripts/fetch-itf.ts` and replayed by `scripts/replay-cases.ts`.
