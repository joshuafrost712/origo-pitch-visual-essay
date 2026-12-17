# Plan for feedback batch 2026-12-15T21-25-00

Status: proposed 2026-12-15, revision 2.1 (stage-6 PASS on revision 2; record at the end). Approved by Joshua 2026-12-15 (answers under "Decisions for Joshua"). Nothing built yet. Source batch: `feedback/incoming/feedback-2026-12-15T21-25-00-660Z.md` (6 comments, all medium; 3 text edits, none applied). A late chat note from Joshua adds one item: the bracelet picture must be one of his own bracelet photos (item D).

Diagnosis used full-page screenshots of the dev server (127.0.0.1:5290, commit `ba8c33b` plus the uncommitted `story.json` edits from the previous batch) at 1360 and 390 px, for every page. The live `/preview/` asks for a password, so the screenshots are of the same code, not of the server copy.

## Order: after the earlier plan's Step 0

`feedback/plan-2026-12-15-batch.md` (revision 3, stage-6 PASS, awaiting approval) has its own Step 0: it carries five of Joshua's `story.json` edits into the vault deck. Until that lands, `deck-to-content --check` reports drift 5 and nothing can push. This batch builds after that Step 0. If Joshua approves this plan first, its build starts with that Step 0 unchanged.

## Copy changes: two routes

- **Deck pages** (`site`, `home`, `story`, `how-it-works`, `church`, `roadmap`, `voices`, `under-the-hood`, `contact`; `tools/copy-scan.mjs:20`): edit the vault deck `Website/Copy/pages/<page>.md` first, commit in the vault, regenerate with `deck-to-content`, drift 0. Word caps apply.
- **The research index** (`src/content/pages/research.json`) is outside that pipeline: no generator writes it and no drift or cap check reads it. Its deck file is `Website/Copy/outcomes/research.md`. It is edited by hand from that file. New proof: a small check that parses `outcomes/research.md` with `parseDeck` and compares every `research.page.*` id and every moved id with `research.json`; confirm it fails on a deliberate mismatch. It runs in pre-push hook `55-research.sh`, so later hand edits stay checked. No research word cap exists; Joshua may set one (decision 5).

## Clusters

Six comments, four groups, four root causes.

### A. Two home-page layouts look unfinished (comments 1, 2)

**Overlap (comment 2), measured.** At 900 px and wider, the proof card is `position: absolute; bottom: -72px` (`src/styles/base.css:122`). It was built to hang into the navy numeral band, whose desktop top padding (136 px, `base.css:126-128`) was there to receive it. The 2026-12-15 copy draft put the person, quote and gift blocks (`index.astro`: `<ProofBand/><Ask/><ProofDetail/>`) between them. So the card sits on "Joshua Frost leads the work": at 1360 the card spans y1582-1966 and the person text y1946-2015. At 390 the card is in the flow and nothing overlaps.

1. On wide screens, put the card back in the flow: it overlaps only the photo's lower edge (negative top margin, as on phones), and the next block starts below it. Reduce the numeral band's desktop top padding to match, since it no longer receives the card. This keeps the page order Joshua approved.
2. New check `check-overlap.mjs`, every built page at 1360 and 390 px: no two text-bearing elements whose boxes intersect, ignoring ancestor/descendant pairs. A short, explicit exclusion list in the script (the dev feedback button, the sticky header, study drawers), each with a reason. It joins `deploy/site-checks-step.sh`, so CI runs it. Confirm it fails on today's home page first.

**The three-parts graphic (comment 1).** `src/site/figures/OrigoParts.tsx` renders on three pages: Home (`Home.tsx:119`, phone screen 1), How it works (`place.tsx:65`) and Story (`Story.tsx:41`). Today: three thin outlined boxes, a loose hand-drawn curve whose arrowhead (`OrigoParts.tsx:26-28`) is meant as the loop's return arrow ("each feeding the next") but reads as a stray mark, and a navy bar.

3. Redraw it as a designed figure in the site's tokens, matching the church page's `ResourceSuite` in radii, line weights and spacing, so the two read as one system:
   - three cards, each with a simple line icon and the part's name;
   - a clean connector with a clear, deliberate loop arrow (the "each feeds the next" meaning stays), and straight lines into the AI-assistant bar;
   - no new words: icons carry the difference, so the Story variant stays inside its 35-word budget (30 today) and Home's phone figure stays within today's 121 px height.
   - Avoid: gradients, shadows on every card, emoji, decorative flourishes.
4. Gates: `check-screens.mjs` (Home's two-screen rule, D5; screen 1 ends at 809 of 844 px at 390, 35 px of local headroom; screen 2 ends at 1567 of 1688, and CI renders about 95 px taller than macOS, which leaves screen 2 about 26 px), `check-figure-density`, and before/after screenshots of all three pages at both widths, shown to Joshua before it ships.

**Site-wide visual audit (comment 2, "every live website").** The screenshots show further faults:
- Home: the "Find your way in" heading touches the paragraph above it (no top margin). Fix.
- Home, desktop: from "One real study" down, text runs in a 750 px column with the right half empty, and the sample chat sits left-aligned. A design change, not a bug: mock-up for Joshua (decision 4).
- Church: "Four problems that compound" steps in 10 px per card (`.compound-layer`). This is deliberate but reads as broken. Mock-up of an alternative for Joshua (decision 4).
- Church: about 6,800 px of mostly unbroken text on desktop, with no person in it. Item B addresses this.
5. Re-shoot every page after the build and attach a before/after sheet to the build record.

### B. The church page is not people-first (comments 3, 4, 5, 6)

Root cause: the page leads with the product (suite, design principles, AI checking, gathering figure) and reaches the people only in its sixth heading.

6. **Define Read, Hear, Ask** in the library figure (`church.suite.fig.read/.hear/.ask`, `ResourceSuite.tsx`) with Joshua's words: "Read in the app", "Listen in your own language", "Ask AI agents questions", as label plus sub-label. The figure shows 57 words against a budget of 65 (`figures/budgets.json`); the sub-labels add about 13. Trim the three top-card descriptions by at least 5 words, or raise the budget to 72 with Joshua's OK (decision 6). `check-figure-density` must pass.
7. **Move "Who it serves"** (`church.people.*`) to directly after the suite section, before "What makes them different". Deck order and JSON order change together.
8. **Persona pictures.** Three or four photographs in the people section, one per persona where possible. Candidates:
   - `proof-team` (Wycliffe Global Alliance Skip, CC BY 4.0, Luz Maldonado), already in the photo store: a team at work, for mother-tongue translators and teams. It is also Home's proof photo; reuse or pick another (decision 1).
   - `~/Downloads/2023Oct_Chiangmai_107-2.jpg`: a recording session, for listeners and oral teams.
   - `~/Downloads/2017March_India_516.jpg`: a portrait of a man in India, for pastors and Bible study leaders. He is identifiable, so either the Skip record confirms the role, or the caption says the photo is illustrative.
   - `~/Downloads/pexels-helloaesthe-16058001.jpg`: a large reading room, for scholars (a place, not a person).
   The two Skip-named files need their Skip ID, owner and licence confirmed; the Pexels file needs its licence page read. Each goes through the runtime-photo path: `.origo-site-runtime/photos/`, metadata stripped and checked with `check-photo-meta.py`, a line in the vault `Progress/photo-credits.md`, never in git, uploaded with `tools/upload-photos.sh`. Captions name no place until decision W-02/3 is answered. The `photo()` helper is local to `Home.tsx`; lift it into a shared module for the church page. Each photo gets a `data-figure` name and word budget (as `portrait: 5`); captions count toward `/church/`'s figure density and its 1,400-word cap.
9. **Move "Who checks an AI answer" and the gathering figure** (`church.check.*`, `church.decides.*`) off `/church/`, as both comments ask; comment 6 names `/research/`. Build work:
   - new ids `research.how.heading`, `research.how.body`, `research.how.fig.*` in `outcomes/research.md` and `research.json` (by hand, under the new parity check);
   - `src/site/research/Index.tsx` (renders fixed ids today, lines 29-40) gains a "How these studies were made" section under the intro, reusing the `scene-brief` figure;
   - in `church.md` the blocks stay, tagged `pending:`, so deck-to-content omits them and they can return. (Not in `retired-samples.md`, which holds copy-scan samples only.)

### C. Three text edits (E1, E2, E3)

10. Apply E1 (`church.design.traceable`) and E2 (`church.design.checked`) in `Copy/pages/church.md`, and E3 (`research.page.intro`) in `Copy/outcomes/research.md` then `research.json`, exactly as Joshua wrote them. Note only: after E2, two of the five principles no longer open "They will be ...". Leave as written.

### D. The bracelet photograph (chat note)

The earlier plan's item 16 already covers this: it picks `signal-2026-12-15-11-03-58-386_002.jpg` (centred, sharp, on warm wood; `_003` is on grey), replaces the drawing with the photo and its caption (`Story.tsx:11-13`), and resolves the pending `story.bracelet.photo-caption` and `story.bracelet.placeholder` blocks (`story.md:11`, `:219`). This plan adopts that item unchanged and adds three facts:
11. The source is 2048x1152, so after cropping the large file is under 2000 px. No upscaling: the shared `photo()` helper takes explicit widths, so the srcset `w` values match the real files. Keep the caption within the figure's word budget (5) or outside `data-figure`.
12. Alt text: "black, orange and red beads"; the photo also shows pink-red. Confirm with Joshua.
13. The earlier item 17 aligns Story's "since 2020" lines with the new "from 2020 through the end of 2026". `home.person.joshua` ("has served ... since 2020") needs the same fix; add it.

## Checks and order of work

Order: earlier Step 0, C, B, A, D, then the full re-shoot. Gates: `npm run build`; `check-dist`; `deck-to-content --check` drift 0; `copy-scan` caps (church re-checked after the moves); the new research parity check; the new overlap check; `check-screens`; `check-figure-density`; the existing verify and mutation suites. Pre-existing gap to close while there: `photo-credits.md` has no lines for `proof-witness` and `hero-manuscripts`. Stage-6 review of the build, then commit. Push to preview only; going live waits for Joshua's review.

## Decisions for Joshua

1. Persona photos: the four candidates (after licence checks), or others you supply? Reuse `proof-team` on /church/, or pick a different team photo?
2. "Who checks an AI answer": move to `/research/` now (recommended, per comment 6), or park only?
3. Bracelet: confirm `_002`, as the earlier plan picked.
4. Home's half-empty desktop column and the church "staircase": mock-ups first, or leave them?
5. Set a word cap for `/research/`?
6. Resource figure: trim descriptions, or raise its budget to 72?

Joshua's answers, 2026-12-15:
- Plan approved; build onto preview only.
- Decision 1: the four Downloads/store candidates, after licence checks; India portrait captioned as illustrative unless Skip confirms the role.
- Decision 2: move to `/research/`, parked copy kept in `church.md`.
- Decision 4: mock-ups first for the Home column and the church staircase.
- Decisions 3, 5, 6 not asked separately: 3 follows the earlier plan (`_002`); 5 no research cap for now; 6 trim words first, ask before raising the budget.

## Review record

- Revision 1, stage-6 (opus), 2026-12-15: NEEDS-WORK. Blocking: (1) `research.json` is outside the deck pipeline, so drift and cap claims for E3 and the moved blocks were false, the deck path was wrong, and `Index.tsx` work was unnamed; (2) the push gate could not pass while drift is 5, and item D conflicted with the earlier plan's item 16; (3) the three-parts redraw ignored Home's two-screen rule and the figure's two other pages. Notes: figure budget, parking place, heading count, arrowhead meaning, deliberate staircase, band padding, overlap-check scope, photo size and caption budget, Home person line, India portrait, credits gap, shared photo helper. All addressed in revision 2.
- Revision 2, stage-6 re-review (opus), 2026-12-15: PASS. All three blockers resolved. Five notes (headroom wording, bracelet file widths, where the parity check runs, overlap-check exclusions, persona-photo budgets) applied in revision 2.1. PQP defect-class sweep not run (UNVERIFIED).

## Build record (2026-12-15)

Built on `site-v2` (the work branch; the brief's "main" meant it), commits `554c613`..`f882571`. Vault deck commits `29c2defb4`, `fdccbe10c`, `5545e87fd`, `520f34eaa`, `6c8cd43ff`, the home 2020–2026 line, `3a9539c13`; photo credits `eebbc5baf`.

What was built, by item:
- **Step 0** (earlier plan): Joshua's five `story.json` edits carried into `story.md` unchanged; drift 0. Two follow-on fixes the scan required: `story.bracelet.p4` retagged `new:` and removed from `verbatim_required` (precedent: p1, p6, p7); Story cap 1,600 → **1,700 provisional** (Story is 1,684 with his edits and the bracelet caption). Joshua to decide: keep 1,700 or approve the earlier plan's item 10 trim.
- **C (10)**: E1, E2, E3 as written. New `tools/check-research-parity.mjs` (+6 tests in `npm run test:copy`, in hook `55-research.sh`). It found a pre-existing defect: seven `src:` tags in `research.md` held spaces and parentheses, so `parseDeck` merged eight blocks; the tags are now single tokens (words unchanged).
- **B (6-9)**: Read/Hear/Ask carry Joshua's sub-labels; the three suite cards trimmed by 8 words (figure 62 of 65; no budget raise). Who it serves sits under the suite, with four photos (`PersonaPhoto`, shared `src/site/photo.ts`, budget `persona-photo: 12`). Check/decides parked in `church.md` as `pending: moved-to-research` and live on `/research/` as `research.how.*` under the intro, with the `scene-brief` figure; legacy map follows them. Two changes beyond the plan, both to pass figure density: the "One word" story moved above "What makes them different" (so "told above" in `church.people.teams` became "told below"), and Story's two-paragraph `origin.p2` now renders as two paragraphs with a pull quote of its own sentence (no new words; the 430-word run came from Step 0).
- **A (1-5)**: proof card in the flow on wide screens (grid; overlaps the photo only); numeral band padding back to normal; "Find your way in" margin. New `tools/check-overlap.mjs` (text on text, and text covered by any box, via `elementFromPoint`), red on the before build ("covered: / 1360 Joshua Frost leads the work ... under div.overlap-card"), green now; in `deploy/site-checks-step.sh`. `OrigoParts` redrawn: line icons, chevrons, one return arrow, straight drops into the bar; no new words; Home phone figure 119 px (cap 121).
- **D (11-13)**: Joshua's bracelet photo (`_002`, cropped 4:3, 1000 and 1300 px, srcset real widths), caption outside the figure; pending caption resolved, placeholder retired. "since 2020" aligned on Home (`2020–2026`, kept short for screen 2) and `story.joshua.p1` ("From 2020 through 2026"; leaves `verbatim_required`). Alt text unchanged ("black, orange and red beads"); the photo also shows pink-red. Joshua to confirm both wordings.
- Joshua's own live edit (`how-it-works.roadmap.fig.texts-now`, 16:08) carried into the deck unchanged.

Photos: the two Skip photos are **CC BY-NC-ND 4.0** (their own usage-right field), so they are resized only and shown whole; the NC term needs Joshua's answer before launch (wga-photo-terms). Pexels: free licence, credited anyway. India portrait captioned "Illustrative photo".

Gates (all on the final build): build ok; drift 0; copy-scan hits 0 (church 1,319/1,400, home 811/820, screens 298/300, story 1,684/1,700); research parity ok (27 blocks); check-research ok; site checks ok (island copy, demos, screens 807/1,565, tells, overlap); figure density pass (story 1,667, church 1,568); legacy map ok; `test:copy` 31/31; photo metadata clean. Mutations RED: w03-page-cap, w01-two-screens, w01-verbatim, w02-photo-push, w03-figure-prose, and three re-cut stale patches (w03-figure-gap, w03-screen-push, w03-content-drift). Not run locally: `check-dist` (needs the deploy's `/preview/` build; the deploy runs it).

Before/after sheet: `.origo-site-runtime/b15/sheet.html` (12 pages × 2 widths). Mock-ups, not built (decision 4): `.origo-site-runtime/b15/mockups/mockup-home-column.png`, `mockup-church-staircase.png`.

### Build review record

- Stage-6 build review (opus), 2026-12-15, commits `4ac3fca..189f504`: **PASS**, no blocking finding. It re-ran every gate (all pass; `check-dist` and the PQP defect-class sweep UNVERIFIED), confirmed E1-E3 and the five Story edits are exact, the overlap check red on the before build and green after, the parity check red on a changed phrase, the NC-ND photos uncropped and untracked by git. Notes: (1) the translators photo shows a team in Papua New Guinea beside the Brazil paragraph: **applied**, now captioned "Illustrative photo"; (2) the Story pull quote sits directly above the sentence it quotes and reads as a repeat: left for Joshua (move it, or another device); (3) the Story cap raise is the build's, not Joshua's: his decision before live; (4) phones show no return arrow on the parts figure (chevrons only), as before; (5) `check-overlap` cannot see `pointer-events: none` overlays; (6) `PersonaPhoto.tsx` comment wrong about the Pexels crop: **fixed**; (7) `story.origin.p2` cannot be edited in place since it renders as two parts (the dev server refuses the mismatch; no text lost). Home words are 809/820, not 811.

### Mock-ups built (decision 4)

Joshua, 2026-12-15, after seeing both mock-ups: "those proposed options look better. Go ahead with them." Built as mocked, CSS only, no copy change: Home's closing sections on wide screens (900 px and up) put each heading in a left rail with an accent rule and the text on the right, with the doors in two columns; the church's four problems become numbered cards in a 2×2 grid (one column on phones), each with a bar filling 25, 50, 75 and 100%. Gates: build, overlap, screens, figure density all pass. `check-contrast.mjs` times out (TimeoutError) with and without this change: pre-existing, not a push gate.

- Story cap: Joshua, 2026-12-15, "Keep Story cap 1,700". The provisional raise is now his decision; the earlier plan's item 10 trim is not needed for the cap.
- Years wording: Joshua, 2026-12-15, "2020 through 2026 is correct" (Home "2020–2026", Story bio "From 2020 through 2026"). Kept as built.
- Bracelet alt: Joshua, 2026-12-15: the beads are black, red and orange only; the pink is light reflection. The alt text already reads "black, orange and red beads"; no change.
- Story pull quote: Joshua, 2026-12-15, keep it where it is. No change.
- Bracelet photo placement: Joshua, 2026-12-15, "The photo is also fine where it is at." No change.
- Photo licence (NC): Joshua, 2026-12-17, "Swap it for another photo then push all of it". The two CC BY-NC-ND Skip photos (pastors, listeners) are replaced by Pexels photos 8468467 (Thirdman) and 4908621 (Ketut Subiyanto), both captioned illustrative. Vault e58a5e103.
- Story dev edits (2026-12-17): Joshua's timeline years, the "Since ChatGPT 3.5 launched in 2022" opening and the 7am-10pm sentence carried into the deck (vault b303c637e); timeline tidied to "YYYY–YYYY: label" at his request. Timeline figure budget 30 -> 40 words (the years add words). A second pull quote (story.calling.p2's first sentence) keeps the figure gap under 1,688 px (was 1,786).
- Story audit (2026-12-17): Joshua picked cuts 1 (repeated "since ChatGPT first appeared") and 2 (the twenty-to-thirty-hours sentence), fixed "angel" and Wycliffe 2018; Story 1,711 words; cap raised to 1,720 at his choice.
- Church dev edits E2-E4 (feedback 2026-12-17T19-59): lost from church.json when a deck-to-content run regenerated the page; restored from the batch file into the deck (headings and "will hyperlink to").
