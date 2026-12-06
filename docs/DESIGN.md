# DESIGN

Committed before any interface code. Every screen follows this file.

## Concept: Night Watch Gazette
A maritime almanac printed on grey magazine paper, lit by an orange flare and a violet chip lamp. Calm, exact, premium. The Flare chip is the hero object.

## Tokens (five roles, plus derived tints)
| Token | Hex | Role |
|---|---|---|
| `--paper` | `#ECE9E2` | page ground, 2 to 3% grain, faint chart grid (32 px minor, 160 px major) |
| `--ink` | `#17141F` | text, hairlines, dark bands |
| `--flare` | `#FF5B1A` | the one action colour per view; the latch when lit; primary buttons |
| `--lamp` | `#6B4CF6` | TapeOut: chips, circuits, onchain badges, explorer links |
| `--signal` | `#0E7C66` | paid, covered, OBSERVED |

Derived: `--mayday #C2361A` for refusals, `--brass #9A7A3E` for numerals and corner ticks. Glows are radial gradients of flare and lamp at 18 to 28% alpha.

Contrast checks: ink on paper 15.4:1; flare button uses ink text on flare (7.9:1); lamp text on paper 5.4:1; signal text on paper 4.9:1; mayday text on paper 5.3:1. Small text never uses brass on paper (brass is for large numerals and ornament only).

## Type
- Display: Newsreader variable, weight 560 to 640, tracking -0.02em.
- Text: Schibsted Grotesk variable, 16/26.
- Labels and numbers: Martian Mono variable, uppercase labels tracked 0.12em, tabular figures for money.
All three are self-hosted through `@fontsource-variable/*`. No external requests.

## Ornament
Hairline rules, numbered section marks (`01 · RESERVE`), brass registration ticks in plate corners, coordinates and a ship's clock in corner labels.

## Motion
One signature motion, on the landing hero: the latch lights. The counter ticks 57, 58, 59, 60, the latch cell blooms from violet to flare, the reserve bar fills into Released. Everything else moves only to explain a change. `prefers-reduced-motion` turns parallax and springs off.

## Components
- Square capsule navbar: floating, centred, 64 px, 14 px radius, paper at 70% with blur, 1 px ink hairline at 10%. Connect wallet becomes an address chip plus a power button that disconnects.
- Plates: `#F6F4EF` sheet, hairline, 16 px radius, brass ticks, pointer-follow glow, 2 px lift.
- Status pills: OBSERVED (signal), REVIEW (brass), NOT OBSERVED (ink 40%), REFUSED (mayday), LIT (flare).
- Money: Martian Mono, tabular, USD₮0 always with its unit, bigint in code.

## Layout rules
- Headline column never overlaps SVG art at any viewport. Plates never cover text.
- Tablet: plate deck at 80% under the headline. Phone: three plates above the headline at 70%, die behind at 40%.
- Tap targets at least 44 px. No horizontal scroll at 360, 390, 430, 768, 834, 1024, 1280, 1440, 1920 px wide.
- Hash routing so the same build runs on Vercel and DeWEB.

## Copy rules
No emoji, no em or en dashes, no hype words, no sample or competitor names, no use of the word fiction in any form. Enforced by `scripts/check-copy.ts`.
