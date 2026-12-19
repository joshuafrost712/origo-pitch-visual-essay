# Plan for feedback 2026-12-18 (Story questions, mock-up layout, Endorsements)

Status: approved by Joshua 2026-12-18 (plan mode, `~/.claude/plans/expressive-chasing-crayon.md`); built on `site-v2`. Sources: a pasted note recommending that the two key questions on /story/ stand out (bold italics, in quotation marks); Joshua's mock-up `~/Downloads/Origo_ A Bracelet for Bible Translators.png` (not shipped); Joshua's request that the recommendations from Marcia Suzuki and others stay on the site as in the first version, under a name other than "Voices" that says they are in favour of the work.

Vault deck commit: `dac3a89` (story.md, voices.md, site.md, home.md, copy-rules.json).

## Decisions (Joshua, 2026-12-18)

- Mock-up scope: the question callouts plus its layout ideas, no new sentences. Left out: the icon strip, the hero subtitle, the rewritten "Where Origo is now", the new About blurb, the tree image and the stock bracelet photo (his own photo stays).
- Question style: a callout as in the mock-up, the questions in curly quotes.
- Page name: Endorsements (route `/endorsements/`, `/voices/` redirects 301); in the main menu and linked from Home.
- Story cap raised from 1,720 to 1,725 (Story is 1,724: the role line and the visible rail label "The story").
- Home link text "All endorsements" (2 words), so Home's first two screens stay at the 300-word cap.
- The callouts count as figures for check-figure-density (budget "question", 40 words). Without that, Story's longest phone run is 2,186 px against 1,688; with it, 1,258.

## What changed

Copy (vault deck, then `deck-to-content`):
- `story.bracelet.p2` and `p6` end at their lead-in colon; the questions are new blocks `story.bracelet.q1`, `q2` in curly quotes; `story.bracelet.p6b` is the following sentence as its own paragraph. `bracelet-p2` leaves `verbatim_required` (as `p4` did on 2026-12-15 when Joshua reworked it).
- New `story.joshua.roles` "Exegete · Researcher · Team leader" (from his bio); `story.rail.label` "The story", now visible.
- `voices.heading` "Endorsements"; `site.nav.endorsements` and `site.footer.voices` point to `/endorsements/`; new `home.voice.more` under Marcia's quote on Home.

Site:
- `src/site/figures/QuestionQuote.tsx`: the callout (a `blockquote`, read by screen readers; decorative SVG mark `aria-hidden`), styled in `figures.css` (Lora italic, orange bar).
- `Story.tsx` / `Bracelet.tsx` / `base.css`: wide photo hero from 900 px (photo on the right 52%, hard edge; the text column stops short of it); narrower, the whole photo then the text (CSS order). The photo follows the h1 in the HTML, so screen readers hear the title first. New photo files `bracelet-wide-1000.jpg`, `-2000.jpg` from the 2048 px source, the same treatment matched per channel to `bracelet-1300.jpg`, no metadata. Chapter rail moves to the left margin at 1200 px and up under its label. About card at the end of the page.
- Rail: `aria-labelledby` its visible label (no double announcement).
- `/voices/` page file renamed `endorsements.astro` (no longer marked `nav="secondary"`, since it is in the main menu); redirects in both htaccess templates and `check-redirects.mjs`; route lists in `check-csp.mjs`, `check-old-routes.mjs`, `public/old-routes.js`, `check-figure-density.mjs` (deck `voices` maps to `/endorsements/`).

## Checks (local, 2026-12-18)

Pass: `npm run build`; `test:copy` (32/32); copy-scan deck (0 hits) and `--dist --require` (0 hits); `deck-to-content --check` (drift 0); `site-checks-step.sh` (island copy, demos, screens, tell 10, overlap 12 routes × 2 widths, enhance); full `check-tells` on /story/ (tell 3 clean after the fade was removed); `check-figure-density` (pass, Story max 1,258 px); `check-old-routes` 10/10; `check-redirects` 23/23; `check-weight`; `check-legacy` 8/8; `check-photo-meta` on the two new files.

Not passing, and not caused by this batch (the same result on a worktree of `202683e`): full `check-tells` tell 8 on / at 390 and trait 7; `check-contrast` (a Playwright timeout after the token pairs pass), `check-no-js` (Home "stage one" to "four" missing), `check:dist` (needs a target argument). `check-edit-in-place` could not start its dev server here because another dev server was already running (pid 93639, not started by this session); it passes on the `202683e` worktree.

Shots: `.origo-site-runtime/b18/shots/` (story at 390, 900, 1360, 1440; home at 390; endorsements at 390, 1360, 1440).

## Deviations from the approved plan (for Joshua)

- **No fade on the hero photo.** The mock-up fades the photo into the page; check-tells tell 3 forbids any overlay, filter or mask on the hero image, so the photo has a hard left edge. A fade would need a recorded exemption in check-tells.
- ~~Phones: text first~~ Resolved by Joshua 2026-12-18: **photo first on phones**, by CSS order only, so the h1 still comes first in the HTML for screen readers.
- Hard photo edge kept (Joshua 2026-12-18: "Keep hard edge").
- **Verbatim guard on q1.** `bracelet-p2` left `verbatim_required` because the check compares whole blocks; the question q1 now has no drift guard. Same treatment as p4 on 2026-12-15.
- About card: `--paper-deep` background (SIL palette has no blue-grey); role-line dots are the copy's own `·` characters in the line colour, not gold; on wide screens the caption sits on the photo's corner.

## Photos

`bracelet-wide-1000.jpg` and `-2000.jpg` uploaded to preview with `bash tools/upload-photos.sh --target preview` (2026-12-18). **When Joshua promotes, also run `bash tools/upload-photos.sh --target live`**, or the live hero image breaks.

## Stage-6 review

Round 1 (stage6-reviewer, opus, 2026-12-18): **NEEDS-WORK.** Blockers: (1) full check-tells failed tell 3 on /story/ (the fade overlay), and the record wrongly said "tells" passed; (2) the phone order differed from the plan with no record, and the 390 px shot predated the change. Notes: caption read before h1, rail label announced twice, Endorsements still `nav="secondary"`, q1 verbatim guard gone, photo upload for live not recorded. All fixed or recorded above; copy, accessibility, rail links, Endorsements and photos passed.

Round 2 (same reviewer, 2026-12-18): **PASS.** Tell 3 on /story/ is 0 at 1360 and 390; the remaining full check-tells failures (tell 8 on /, trait 7) match the 202683e baseline exactly; phone order and the h1-first reading order confirmed in dist and the retaken shots; rail aria-labelledby and the Endorsements page marker confirmed; the record matches the build. Shots retaken after round 2.

Live (2026-12-18): 4a8c225 promoted to https://origohub.org/ after a GO-LIVE security delta review (stage6-reviewer Opus, GO, 0 blocking). Deploy run 50435612408 succeeded. Verified on live: /story/ has 4 story-question hits, /voices/ returns 301 to /endorsements/, /endorsements/ returns 200 with Marcia Suzuki, Home shows 'All endorsements', check-redirects 23 of 23.
