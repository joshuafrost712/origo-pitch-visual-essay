# Plan for feedback batches 2026-12-17 (two files)

Status: proposed 2026-12-17, revision 2.1 (stage-6: revision 1 NEEDS-WORK, revision 2 NEEDS-WORK on one small item, fixed in 2.1; record at the end). Approved by Joshua 2026-12-17 (answers under "Decisions for Joshua"). Build in progress. Sources:
- `feedback/incoming/feedback-2026-12-17T19-59-47-586Z.md`: 7 comments (all medium) and 13 text edits. E1-E13 are already in the vault deck and on preview (commits 0839a7a, f3e5d44, 82b42bb). This plan does not redo them.
- `feedback/incoming/feedback-2026-12-17T20-06-09-008Z.md`: 1 comment (medium), Home's proof photo.

Preview HEAD at planning: `82b42bb`. Word counts at planning (deck scan, `--figures $W/Copy/figures.md`, 0 hits): home 809/820, story 1,711/1,720, how-it-works 943/1,100, church 1,317/1,400, roadmap 767/800. Word counts below use the scanner's own `words()` (`tools/copy-scan.mjs:123`). Every non-pending block except `*.fig.alt` counts toward its page cap, figure labels included (`copy-scan.mjs:256`).

Mock-ups: `.origo-site-runtime/b17/mockups/` (`mockup-church-opening.png`, `mockup-church-tabs.png`, `mockup-story-rail.png`, `mockup-home-photo-1.png` to `-4.png`), drawn into the live dev pages in a browser only; nothing in them ships.

## Clusters

Eight comments, four groups, four root causes.

### A. /church/ opens with the product, not the need (comments 4, 7, 6)

Root cause: the page starts "The Origo Project plans to make ..." and states the problem only in its fifth section. Joshua wants the page to establish the need first; comment 7 folds the four problems into that opening; comment 6 moves "What makes Origo books different" above "One word can make a world of difference".

New page order:
1. **For the global church** (h1), then the need opening (A1) with the chart (A2) and the four problem cards (A3).
2. Resources you can read, hear and talk with.
3. Who it serves (tabs, item B).
4. **What makes Origo books different** (moved up, comment 6).
5. One word can make a world of difference.
6. Why Origo starts in Bible translation.
7. In your language.
8. For translation teams.

`church.people.teams` says the witness story is "told below": still true.

**A1. Copy: Joshua's own sentences, verbatim** (new blocks `church.need.*`, 192 words):

> The global church needs to know both what God's word says and what it means. Christians who speak languages other than English have very little access to information about what the Bible meant in its original culture and language.
>
> *[chart, A2]*
>
> The problem is even worse for those who prefer to learn orally, because there are even fewer trustworthy materials they can listen to.
>
> *[Four problems that compound: the cards, A3]*
>
> The end result is that people who do not speak English and will not buy expensive books written in academic language will not have access to learning much about what the Bible meant in its original context. As I have traveled the world training Bible translators, I have found that this is one of the largest barriers in Bible translation and in local discipleship efforts.
>
> What would it take to give people the ability to listen to—or even converse with—trustworthy resources that clearly and memorably explain the meaning of the Bible in its original context?
>
> Answering this question has been my full time job since 2020 when I joined SIL Global's "Oral Translation Services" department. Now, in 2026, the "Origo Project" is being launched to meet this need.

Then the existing lead ("The Origo Project plans to make free Bible study resources ...") follows unchanged.

Changes from his comment, each needed or optional:
- Needed: three of his sentences were instructions ("we need to clearly establish that ...", "We also then need to establish that ...", "Then we need to show that ..."); they become the statements above, his words kept.
- Needed: the quotation marks he put around "what God's word *says* and what it *means*" (marking the phrase as his message) are dropped in the statement.
- Needed: "--" becomes an em dash.
- Optional (decision 3): italics on *says* and *means* (he wrote them so; the deck has no inline emphasis yet, so this is a small `em` field like the existing `mark`); "full-time" with a hyphen; drop the quotation marks around "Origo Project" (the rest of the site writes it bare); "Oral Translation Services" kept in quotation marks as he wrote it.

**A2. The commentary chart.** Joshua asked for commentary counts on one Bible book in English, Chinese, Arabic, Spanish and French, from a trustworthy source. Research on 2026-12-17 (Romans) found no source both trustworthy and comparable across languages:
- Open Library (subject Romans + commentaries + Bible): English 348, Chinese 0, Arabic 0, Spanish 5, French 6. Internet Archive: 251, 0, 1, 2, 8. Both are English-language catalogues, so the zeros mean "not catalogued here", not "none exist". A skeptical reader could fairly call such a chart misleading.
- WorldCat is the right source (`su:"Bible. Romans -- Commentaries"` with the language filter), but its counts render only in a browser or through a keyed API. Library of Congress has no language index. HathiTrust refused.
- No published statistic from SIL, Wycliffe, Langham or Logos was found on commentaries by language, or on audio Bible-study resources.

Options (decision 1): (a) read the five WorldCat counts by hand in a browser (Joshua, or Claude in the browser pane with his OK); the caption names WorldCat, the query and the date; **recommended**. (b) Joshua supplies numbers from a source he trusts. (c) Build the section without the chart now; add it when numbers exist.
The chart: horizontal bars in site tokens, `data-figure="commentary-counts"`, budget 35 (title, five labels and five counts; numbers count in `words()`). The source caption (WorldCat, query, date) sits outside the figure as a credit line. All of it is page words too (about 20-30). Avoid: 3D bars, gradients, an icon per bar, a log scale that hides the gap.

**A3. The four problems inside the opening.** The `church.problem.*` blocks and the approved numbered cards (`CompoundingProblems`) move after the "learn orally" sentence. `church.problem.heading` changes from a `## Four problems that compound` heading block to the body `**Four problems that compound**` with the id unchanged: `deck-to-content.mjs` (lines 68-83) turns a bold-only body into a `label` node, `DeckPage` renders a label as an h3, and the `place.tsx` anchor for `CompoundingProblems` stays on the same id. The build checks the h3 in the built page. No word change.

**Church words:** 1,317 + 192 (A1) + 6 (tab labels, B) + about 20 (chart) = about 1,535 of 1,400. Joshua prefers an audit with options before a cap rise (decision 2):
- (a) Cut blocks the new opening now repeats: `church.forge.questions` (48), `church.lwc.body` (53), `church.teams.consultant` (47). Measured 48 + 53 + 47 = 148: church about 1,387.
- (b) Cut (a)'s first block only and raise the cap to 1,500.
- (c) Raise the cap to 1,550 and cut nothing.

### B. "Who it serves" should work like the tabs on sil.org (comment 5)

The section Joshua pointed to (global.sil.org home page, a Stackable tabs block) is three pill-shaped tabs over one large photo, with a white card on the photo holding one short statement and a "Learn more" link. It is a real ARIA tablist (tablist, tab, tabpanel), it does not rotate on its own, and one panel shows at a time (checked in a browser 2026-12-17).

B1. Build "Who it serves" the same way: five tabs (Translators, Translation teams, Pastors, Listeners, Scholars; new deck blocks `church.people.tab.*`, 6 words, page words), one wide photo per tab, the persona paragraph in a white card on the photo.
- Accessible: `role="tablist"`, arrow keys move between tabs, one tab stop, `aria-selected`, panels labelled by their tabs. No autoplay.
- Without JavaScript, and below 600 px, all five panels show stacked (photo, then text), as today.
- `data-figure="persona-photo"` stays on each photo, not on the tab set, so figure density counts as today (credits only, budget 12 each) and the persona paragraphs stay prose.
- Photos: `proof-team` already illustrates Translators, and "Translation teams" has no photo. Decision 4: a fifth Pexels photo for Translation teams (**recommended**), or that tab shows its card on a plain navy panel.
- Avoid: auto-rotating carousels, dots instead of labels, text in images, a card that hides faces.

### C. /story/ (comments 2, 3)

**C1. Zambia leaders (comment 3).** New paragraph `story.zambia.p5` after "In Zambia I saw what stands in the way ...", Joshua's sentences verbatim except one needed change ("the OBT movement" becomes "the oral Bible translation movement": the prose spells it out elsewhere, e.g. `story.zambia.p1`, and the bare acronym appears only in the timeline):

> I shared the idea with multiple leaders in the oral Bible translation movement. All of them were excited and urged me to pursue it. So, I began to pursue making such a system the moment I returned home.

`story.calling.p1` then drops its opening "So in the months after Zambia I began to build." (it would repeat the new last sentence). Words: +38 − 10 = +28.

**C2. A chapter rail (comment 2).** A side graphic that shows readers where they are in the story, like the chapter marks on a YouTube scrubber.
- Wide screens (≥1100 px): a sticky rail in the right margin, beside the 750 px text column. It lists all nine chapters (the story's h2 headings, read from the content, no new words). A thin line fills as the reader scrolls; the current chapter is bold with an orange tick; each entry links to its section.
- Years (decision 5): optionally each chapter carries a year from the timeline where one fits: 2010–2018 A slow start with languages; 2023 Where Origo came from; 2020–2026 What the Spoken English Bible taught me; 2026 Speaking in Zambia; 2026 From a side project to a calling. New blocks `story.rail.*`, 7 page words. No "Now" or "Next" labels.
- Phones: a slim sticky bar under the header showing "4/9 · Speaking in Zambia" (numerals and a slash, no code words) and a progress line. It is a disclosure (`<details>`-style button with `aria-expanded`), not a dialog; opening it shows the chapter links.
- The in-text timeline figure stays where it is, so figure density at 390 px is unchanged.
- `<nav aria-label>` (label from a deck block), `aria-current="location"` on the current entry; IntersectionObserver, no scroll handlers. Without JavaScript the rail is a static list of links.
- `check-overlap`: exclude only the phone bar (sticky, like the header). For the wide rail, add an assertion instead: the rail's box never intersects the text column at 1100, 1360 and 1920 px.
- Alternative not recommended: the rail lists the eight timeline entries. The story is not in date order (key terms 2023 comes before the Spoken English Bible 2020), so the highlight would jump backwards.
- Avoid: a floating widget over the text, scroll-jacking, animation on every scroll tick.

**Story words:** 1,711 + 28 (C1) = 1,739; with years +7 = 1,746. Cap 1,720. Audit options (decision 5):
- (a) No years. Cut "The results were strong enough that I kept going." (`calling.p1`, 9; the 7am-10pm sentence says it more vividly), "The texts and tools work backward toward that." (`future.dream`, 8) and "Spanish came no easier as a teenager." (`road.p1`, 7): **1,715**.
- (b) With years. The first two cuts, plus "Struggle was all I knew when it came to language learning." (`road.p1`, 11): **1,718**.
- (c) Keep every sentence; raise the cap to 1,750.

### D. Content in the wrong place (comment 1, Home photo comment)

**D1. "Three roadmaps, one story" leaves /how-it-works/ (comment 1).** Joshua names "the story part or someplace else that outlines the future". Decision 6:
- (a) /roadmap/ (**recommended**): it already outlines the future. The section goes after `roadmap.intro`, before the four stages: heading, body, lanes figure, beta line. Ids become `roadmap.lanes.*`; `RoadmapLanes` (`NewFigs.tsx`) hard-codes the `how-it-works.roadmap.fig` prefix and gains a prefix prop. `how-it-works.roadmap.dates` is dropped, because /roadmap/ says it already (`roadmap.dates`). /how-it-works/ gets a 3-word link, "See the roadmap". Words: 99 move: roadmap about 866 of 800; how-it-works about 830 of 1,100. Options: trim the moved lane notes and body by 66 to fit 800, or raise the cap to 870.
- (b) /story/ "What we hope Origo becomes": Story is at its cap, so 99 more words need deeper Story cuts or a cap of about 1,820.

**D2. Home proof photo supports the Spoken English Bible case study.** Papyrus 52 leaves the proof panel (it stays in the photo store; the hero still shows manuscripts). Pexels candidates, all under the Pexels licence (commercial use allowed; re-read on each photo page before download):
1. 3182780, fauxels: two men at an iMac with coffee, talking over the screen (6000×4004).
2. 4623333, Ketut Subiyanto: a small group leaning in at one computer (6046×4024). **Recommended**: Joshua asked for a team, talking and working at a computer.
3. 7681838, Mikhail Nilov: a man with a headset beside a colleague at a screen (6000×4000); the headset hints at audio work.
4. 5055742, Ketut Subiyanto: two men working on one laptop (5304×2497; crops to 3:2).

New alt and caption (deck): alt "A small team talking around a computer." Caption "Illustrative photo: <photographer>, Pexels". Photo path as before: download, crop 3:2, 2000 and 1000 px, strip metadata (`check-photo-meta.py`), a line in vault `Progress/photo-credits.md`, upload with `upload-photos.sh --target preview`, never in git.
- Phones (under 700 px) hide the proof photo today to keep Home's two-screen rule (`base.css` 323-330), so the new photo shows on tablets and desktops only.
- Home words: the caption goes from 8 to about 5 words (809 → about 806 of 820). Two-screen rule unaffected (same frame).

## Order of work and gates

Order: deck copy first (A1, A3, B labels, C1, C2 years if chosen, D1, D2 caption), committed in the vault before `deck-to-content`; then code (A2 chart if numbers exist, B tabs, C2 rail, D1 placement, D2 photo).

Before any `deck-to-content` run: `git diff --stat src/content/pages/`; carry any live dev edit of Joshua's into the deck first. Never checkout or stash a page JSON. If his uncommitted edits block a push, push from `.origo-site-runtime/pushclone`.

Gates: `npm run build`; `deck-to-content --check` drift 0; copy scan with `$W/Copy/figures.md` (caps as decided); `check-research-parity`; `check-island-copy`; `check-overlap` (phone bar excluded, rail assertion added); `check-screens`; `check-figure-density` (church and story at 390); `check-csp.mjs` via `tests/apache-local.sh`; `check-demos`; `test:copy`. New checks, each shown red first:
- tabs: on /church/ at 1360, clicking each tab shows exactly one panel; ArrowRight moves focus and selection; at 390 all five panels are visible; with JavaScript off, all five panels and their text are visible.
- rail: on /story/ at 1360, scrolling to each h2 makes its entry `aria-current`; the rail never intersects the text column; with JavaScript off, every chapter link is present and visible.
(`check-no-js` checks only each page's h1, first block and og tags, so these two no-JS cases live in the new checks.)

Re-shoot /church/, /story/, /how-it-works/, /roadmap/ and / at 1360 and 390; before/after sheet in `.origo-site-runtime/b17/sheet.html`. Stage-6 build review (opus). Commit without a Claude trailer; push `site-v2` to preview only; verify with `tools/check-live.mjs --target preview`.

## Decisions for Joshua

1. Chart numbers: WorldCat counts read by hand (recommended), your own source, or build without the chart for now?
2. Church words (about 1,535 of 1,400): cut three repeating blocks (a), one cut and cap 1,500 (b), or cap 1,550 (c)?
3. Italics on *says* and *means*, "full-time", and quotation marks around "Origo Project": as you wrote them, or tidied?
4. Translation teams tab: a fifth Pexels photo (recommended), or a plain card?
5. Story (1,739 or 1,746 of 1,720): option (a) no years, (b) years, or (c) cap 1,750?
6. "Three roadmaps": /roadmap/ (recommended) or Story; and trim to fit or raise the roadmap cap to 870?
7. Home proof photo: candidate 2 (recommended), 1, 3 or 4?

Joshua's answers, 2026-12-17:
- Plan approved, with the stated defaults: his wording kept, only "--" to an em dash (decision 3: no italics, quotation marks as written); a fifth Pexels photo for Translation teams (decision 4); "Three roadmaps" to /roadmap/, trimmed to fit its 800 cap (decision 6).
- Decision 1: WorldCat counts read by hand in the browser pane, captioned with source, query and date.
- Decision 2: (a) cut `church.forge.questions`, `church.lwc.body`, `church.teams.consultant` (parked as `pending:`), church about 1,387.
- Decision 5: (b) rail with years; cut the "results were strong enough", "work backward toward that" and "Struggle was all I knew" sentences; Story about 1,718.
- Decision 7: candidate 2, Pexels 4623333 (Ketut Subiyanto).

## Review record

- Revision 1, stage-6 (opus), 2026-12-17: **NEEDS-WORK**. Blocking: (1) rail years count toward Story's cap, and the cuts were 9 and 8 words, not 10 and 8; (2) a `data-figure` on the whole tab set would count the persona paragraphs as figure text and fail density; tab labels and chart words are page words, so church lands near 1,535, not 1,490; (3) `check-no-js` cannot prove tab panels or rail links render without JS; (4) the draft copy reworded about ten of Joshua's phrases, one changing meaning ("explain the meaning of the Bible" became "explain the Bible's original context"). Notes: comment 1 names Story first, so the destination is a decision; D1 counts 99 words and `RoadmapLanes` needs a prefix prop; excluding the wide rail from `check-overlap` would hide the defect it exists to catch; rail must list all chapters, with no "Now"/"Next" and no code word "of"; decision 4 was muddled; candidate 2 fits "a team" better; A3 must say how the heading becomes an h3; mock-up file names; CSP gate command; caps should come with audit options first. All addressed in revision 2. The reviewer could not open the Pexels pages or sil.org (no browser): both were checked in the browser pane during planning.
- Revision 2, stage-6 re-review (opus), 2026-12-17: **NEEDS-WORK**, one small blocker: A3 did not say which deck form makes a `label` node (a plain body under that id becomes a `<p>`). The four revision-1 blockers are resolved; arithmetic confirmed with `words()` (A1 192; church 1,535; story 1,739/1,746, options 1,715/1,718; roadmap 866; how-it-works 830); nine h2 on /story/. Notes: dropped quotation marks and the third instruction sentence unlisted; church cuts measure 148 (1,387); "never spells out OBT" inexact; chart words could pass a 25 budget. All applied in revision 2.1. Not re-reviewed after 2.1 (text-only fixes to the reviewer's own findings).

## Build record (2026-12-17)

Built on `site-v2` from `82b42bb`. Vault: deck `222fe8cf6`, photo credits `b04c9fc31`.

What was built, by item:
- **Answers after approval** (Joshua, 2026-12-17, asked when the exact counts came in): church cap 1,400 → **1,410** (the chart's title, labels and source line are 23 words by the scanner's `words()` (title 3, five labels at 2, source line 10), more than the plan guessed; church 1,405 with them); "Three roadmaps" trims (body to its last sentence, beta line parked) and roadmap cap 800 → **830**. Caps and reasons in `tools/copy-scan.mjs`.
- **A (church)**: need opening in Joshua's words (`church.need.*`), with "--" as an em dash only; `church.problem.heading` as a bold-only body (a label node, rendered h3) with the numbered cards after the "learn orally" sentence; "What makes Origo books different" above the witness story; `church.forge.questions`, `church.lwc.heading` (the section had no other block) and `.body`, `church.teams.consultant` parked as `pending: cut-2026-12-17`. One change beyond the plan, to pass figure density (2,334 px at 390 after the move; cap 1,688): a pull quote of `church.design.plain`'s own first sentence, the device Joshua approved on /story/ (now `figures/PullQuote.tsx`, shared). Church 1,382 of 1,410 (chart blocks parked), gap max 1,591.
- **A2 (chart)**: `CommentaryCounts.tsx` (SVG bars, no inline style; budget `commentary-counts: 35`), placed after `church.need.p1`, renders nothing until the count blocks exist. The blocks are in the deck as `pending: worldcat-counts` with `COUNT_*` placeholders. **Not done:** WorldCat shows a Cloudflare "verify you are human" check after its terms dialog (which Claude ticked with Joshua's OK); Claude may not complete it. Joshua: clear it in the browser pane, or run the query yourself; then the counts go into `church.md`, the `pending:` tags come off, and the chart shows.
- **B (tabs)**: `PersonaTabs.tsx` + `src/scripts/persona-tabs.ts`. Server HTML is the stacked no-JS form, tab bar `hidden`; at 600 px and wider the script makes an ARIA tablist (one tab stop, arrows, Home/End). Each photo keeps `data-figure="persona-photo"`. Translation teams photo: Pexels 7681838 (Mikhail Nilov), captioned illustrative. `LinkedTxt` moved to its own module so the tabs can render the Translators link.
- **C1**: `story.zambia.p5` verbatim except "OBT" spelled out; `calling.p1` loses its opening; the three cuts of option (b). **C2**: `ChapterRail` in `Story.tsx` + `src/scripts/chapter-rail.ts`; years `story.rail.*`; nav label `story.rail.label` ("Chapters", a label node). Breakpoint **1200 px**, not the plan's 1100: at 1100 the margin beside the 750 px column is too narrow for the chapter names. Below 1200 the rail is the sticky "4/9 · chapter" bar. A chapter becomes current when its heading passes the top quarter of the viewport (so the one-paragraph "Where Origo is now" lights up). Story 1,719 of 1,720.
- **D1**: `roadmap.lanes.*` after `roadmap.intro`; `RoadmapLanes` takes a prefix; /how-it-works/ links "See the roadmap". Roadmap 827 of 830; how-it-works 830 of 1,100.
- **D2**: Home proof photo `proof-seb` (Pexels 4623333, Ketut Subiyanto), caption and alt in the deck; phones still hide it. Home 807 of 820.

New and changed checks: `tools/check-enhance.mjs` (tabs and rail, with and without JS, and the rail against the text column at every chapter at 1200/1360/1920): red before the build (36 failures), green after. `check-overlap.mjs`: the rail's own text is left out of the boxes because it is sticky (its boxes go stale as the check scrolls); the rail still counts as a cover. It joins `deploy/site-checks-step.sh`, so CI runs it.

Gates (final build): build ok; drift 0; copy scan 0 hits; research parity ok (27); `test:copy` 31/31; `check-enhance` ok; site checks ok (island copy, demos, screens 807/1,565, tells, overlap 12 routes × 2); figure density pass (story 1,645, church 1,591); legacy map ok; photo metadata clean (20); photos uploaded to preview. **Not run locally:** `check-csp.mjs` via `tests/apache-local.sh` (httpd may not read its config under ~/Documents: "Operation not permitted", with and without the sandbox); CSP is checked on preview after the push instead.

Re-shoots: `.origo-site-runtime/b17/after/` (/, /church/, /story/, /how-it-works/, /roadmap/ at 1360 and 390).

### Build review record

- Stage-6 build review (opus), 2026-12-17, uncommitted build on `82b42bb`: **NEEDS-WORK**, two small blockers, every named gate re-run and passing. (1) Without JavaScript, below 1200 px, the rail stayed pinned (367 px of links over 43% of a phone screen); the gates missed it. **Fixed:** below 1200 the rail is sticky only once the script has made it collapsible; new `check-enhance` case (390 and 1000, no JS: the rail scrolls away), red before the fix (2 failures), green after. (2) The record said the chart words were 17; they are 23. **Fixed.** Notes: rail could go stale after a long jump: **fixed** (`scrollend` recomputes once the scroll ends); phone bar lacked the "·": **fixed** (CSS); tab panels lacked `tabindex="0"`: **fixed** (set in tabbed mode only); h1 → h3 skip at "Four problems" (planned, A3), the extra parked `church.lwc.heading`, and the /church/ pull quote are left for Joshua to see. The rail mutation (rail moved over the text) turned both `check-overlap` (36 hits) and `check-enhance` red, so the overlap change hides nothing. CSP: 0 `style=` attributes and 0 inline scripts in the five pages. Fixes not re-reviewed (each targets a finding; all gates re-run green).

### Deploy record

- `51ebac4` pushed to `site-v2`; the pre-push hooks passed, including `check-csp` under the real Apache config (ok on / and /preview/). The deploy's Site checks failed on `check-enhance`: it did not serve the `/preview/` build under its base (run 50159006101). Fixed in `340f4da` (`serveDist(..., { base: 'auto' })`, as check-overlap does; ok on both builds locally); deploy run 50159668595 succeeded.
- `tools/check-live.mjs --target preview`: /church/ "Oral Translation Services" 1 and `persona-tab-teams` 1; /story/ `data-rail` 1 and the Zambia-leaders sentence 1; /roadmap/ "Three roadmaps, one story" 1, /how-it-works/ 0; / `proof-seb` 3.
- Open: the commentary chart's WorldCat counts (Cloudflare check, Joshua). Going live waits on Joshua's review.

### Commentary chart counts (A2, 2026-12-17)

Joshua's choice of source (decision 1 revised): free online commentaries on Romans, two free Bible study sites merged, each commentary counted once. Counts: English 52, Spanish 1, French 0, Chinese 1, Arabic 0. The credit line reads exactly: "Source: commentaries listed for Romans 1:1 at Bible Hub and Blue Letter Bible, each counted once, 17 December 2026".

- First site: the Romans 1:1 commentary list at https://biblehub.com/commentaries/romans/1-1.htm has 43 sources; 42 without the Treasury of Scripture Knowledge (cross-references, not commentary). Its Spanish, French and Chinese sister sites (bibliaparalela.com, saintebible.com, cnbible.com) carry no commentaries.
- Blue Letter Bible: https://www.blueletterbible.org/kjv/rom/1/1/t_comms_1047001, "Text Commentaries", 284 items from 26 authors; 14 have Romans material (Guzik, The Bible Says, Chuck Smith, Matthew Henry, Jamieson-Fausset-Brown, Lightfoot, McGee, Westerlund, Acton, MacArthur introduction, Kress, Essex, Trapp, Poole). Spanish 1 (Guzik, Romanos), Chinese 1 (The Bible Says), French 0, Arabic 0.
- Merge: 42 + 10 Blue Letter Bible authors not on the first site; Guzik, Matthew Henry, Jamieson-Fausset-Brown and Poole are on both and count once.
- Rejected, kept as support: WorldCat subject query `su:"Bible. Romans -- Commentaries"` returns 135 records in all (English 64); keyword "Romans Commentary", printed books, returns English 12,477, French 759, Spanish 390, Chinese 273, Arabic 71, with off-topic records (Virgil, Austen, Galen); exact counts would need about 1,250 API pages and WorldCat answers 429 after about 8. Library of Congress catalogue (SRU, `dc.subject="Bible Romans Commentaries"`, 558 records, 555 unique, by MARC 008 language): English 421, German 59, French 11, Spanish 6, Arabic 2, Chinese 0.
- Gates: the credit names a guarded site, so copy-scan gained `allow_text` (a term is excused only inside an exact allowed sentence; fixture rule and test added) and the private rules entry allows that one credit sentence (Joshua, 2026-12-17). Church cap 1,410 to 1,420 (Joshua, 2026-12-17); church is 1,417. Build, copy-scan (deck and dist), figure density (commentary-counts 15 words), overlap, screens, check-enhance and test:copy (32/32) pass; /church/ shot at 1360 and 390 px.
- Live (2026-12-17): GO-LIVE security delta review 3044bed..7bd58bf (stage6-reviewer Opus): GO after fixes, 0 security defects. Fix: 12 photos the new pages load were missing on live; `tools/upload-photos.sh --target live` uploaded 20 files and all 12 paths return 200. Joshua's go ("Yes, all of preview"); approvals line added; `7bd58bf` pushed to `live`, run 50225974074 success; `check-live --target live`: church/ chart title 1, credit 1, `COUNT_` 0; story/ `data-rail` 1; / `proof-seb` 3. Review notes applied after on site-v2: an allow_text test case that fails if the span check is loosened, two stale comments fixed.
