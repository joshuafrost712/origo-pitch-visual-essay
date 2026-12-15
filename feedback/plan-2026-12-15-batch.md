# Plan for feedback batch 2026-12-15T17-26-18

Status: proposed 2026-12-15, revision 3; stage-6 PASS on revision 2 (record at the end). Waiting on Joshua's approval. Nothing built. Source batch: `feedback/incoming/feedback-2026-12-15T17-26-18-828Z.md` (7 comments, all medium; 9 text edits, all already applied to `src/content/pages/story.json`, uncommitted).

## Step 0: carry the nine edits into the copy deck

Page JSON is generated from the vault copy deck (`W/Copy/pages/*.md`, `W/Copy/outcomes/*.md`). The pre-push hook `40-content-drift.sh` runs `deck-to-content --check` on every push, and it reports drift 5 today: Joshua's edits to `story.bracelet.p4`, `bracelet.p6`, `road.p1`, `road.p2` and `origin.p2` are in `story.json` but not in `story.md`. Until they are, nothing can push. So the first commit writes them into the deck, unchanged, and confirms drift 0. No "approved deck:" line exists in `W/Human Verification/copy-approval.md`, so the check reads the vault at HEAD: the deck edit is committed in the vault first. Every later item names its deck or outcome file and edits there first.

## Clusters

The seven comments fall into four groups with four root causes.

### A. The study pages read as internal reports (comments 1, 2, 3)

Two root causes, measured on the built pages.

**Layout.** Every cited passage renders as an appendix in the page flow (`research.css` line 76: "an appendix in the flow; the :target panel becomes a drawer"). Visible words, panels versus the rest: king-drinks 37,523 / 6,642; akris 30,815 / 1,620; martyreo 55,556 / 6,434. Hiding the panels removes most of the scroll. King-drinks still has about 6,600 words, 5,894 of them in the report body.

**Framing.** King-drinks is written for a reader who saw the July report. This happens in two places:
- Page words (`research-king-drinks-conquered-water.json`, deck `W/Copy/outcomes/king-drinks-conquered-water.md`): the title "a study run twice", `story.p2`, the `since.*` aside, `report.note`.
- The report body (`src/content/generated/research/king-drinks-conquered-water/report.json`, a corpus export): a "Since the July report" heading after "Verdict" (the one Joshua highlighted), a table "In July | Now | New since July", "(July)" tags on about 40 records, and "Records from the July report come first" in each of four tiers. "July" appears 61 times. The body is guarded by the export-drift check, so it changes only by a corpus-side rewrite of the app report and a re-export.

Akris has one dated page paragraph ("as it stood ... on 8 July 2026. Run again on 11 December 2026").

1. **Panels open as a drawer and close by clicking beside it.** A panel shows only as the drawer (desktop) or sheet (mobile) when its citation is clicked. Hiding applies only under `@supports selector(:has(*))`, because a citation targets a row inside the panel and opens it through `:has(:target)`. A browser without `:has()` keeps today's appendix, so it can still reach every citation. Each open panel gets a CSS-only backdrop link behind it (`href="#c-<n>"`, back to the citation), so a click beside the drawer closes it, as Joshua asked. The "Back to the study" control stays. Backdrop links carry `tabindex="-1"` and `aria-hidden`, sit after the panel's first Tab stop (so `w10-keyboard-tab` holds), and are hidden in the no-`:has()` and no-CSS modes. No script; CSP unchanged.
2. **Checks that can fail.**
   - New: with no panel targeted, at 1360 and 390 px, no panel is in the flow (page height and panel rects), and clicking the backdrop clears the target.
   - Rework the side-by-side check (`check-research.mjs` 226-244) to open each panel before it measures. Hidden rows measure 0, so as written it would pass vacuously at 390 and fail falsely at 1360.
   - Re-run mutation `w10-side-by-side` and confirm it goes red at both widths. Add a mutation that restores the appendix and confirm the new check goes red.
   - Re-cut the `w10-en-notice` and `w10-en-notice-open` patches if the edit touches their context in `research.css` 185-189, so `mutate.sh` reports RED, not exit 2.
3. **Retitle.** "A king drinks from the brook: a study run twice" becomes "A king drinks from the brook". One id, `king-drinks-conquered-water.page.title`, drives both the study h1 and the `/research/` card; edited in the outcome deck.
4. **First-time-reader copy, page words.** Delete the `since.*` aside. One dated line at the top replaces it, for example: "Updated December 2026: this study was re-run on the current corpus. Its conclusion did not change." Rewrite `story.p2` and `report.note` so nothing refers to an earlier version. The same for akris's dated paragraph; martyreo checked for the pattern.
5. **First-time-reader copy, report body.** Rewrite the king-drinks app report in the corpus so it reads as one report: the "Since the July report" section and table go; "(July)" tags and the July-first ordering go; "The July verdict holds" becomes a plain verdict. Then re-export with `tools/export-study.mjs` and pass the export-drift check. This is a report rewrite, not a copy edit; it needs a corpus-side claim.
6. **Shorten the body.** In the same rewrite, fold each tier's record list into a closed `<details>` under a one-line summary, so the page leads with the argument. The `Study.tsx` callout renderer (lines 68, 78-85) joins callout lines into one `<p>`, so it is changed to keep a folded list as a list. Target, counted as rendered `innerText` with every `<details>` closed: under 2,500 words visible outside panels on king-drinks, measured before and after.

### B. Links that leave the new site (comment 4)

Root cause: two link sources still point into the old app at `/legacy/`, which Joshua reads as "back to GitHub". The source has no `github.com` or `localhost` link. The built site has five `/legacy/` links outside `/legacy/`:
- `contact.json` `contact.form.link` ("Two ways to be part of it") to `/legacy/#/together` (1 link).
- `DeckPage.tsx` line 46, the "full letter" links on `/voices/` to `/legacy/#/recommendations/<voice>` (4 links).

7. **Contact.** Port the legacy "Two ways to be part of it" content (progress updates, beta testing) into `/contact/` as a short section and point the link at its anchor. Contact is at 392 of its 450-word cap, so the port is trimmed to fit (about 55 words) or the cap is raised with Joshua's OK. Update `legacy-map.json` lines 275-280, which say the sign-up words stay in the old app until W-04.
8. **Voices.** One page per full letter (`/voices/<name>/`), because `/voices/` is at 280 of 350 words and cannot hold the letters. Each new page gets a `PAGES` entry and a cap in `copy-scan.mjs`. Retarget the four links.
9. **Check.** A rule in `check-tells.mjs`: no built page outside `/legacy/` links to `/legacy/` (with or without the `/preview/` base prefix), `github.com` or `localhost`. Confirm it fails on today's build first.

### C. The origin story repeats itself and lacks a picture (comments 5, 6)

Root cause: "Where Origo came from" and "What the Spoken English Bible taught me" make the same first point twice: the dictionaries hold the evidence but are not organized for translators. The second section then turns to a different point, format for listeners. Comment 6 asks for the whole argument map before any rewrite.

The argument the whole Story makes: translators deserve trustworthy resources in their language and format. The evidence and the tools now exist. So Origo can build them, with people checking the AI.

| Step | Common ground the reader already has | Fact to introduce | Where | How |
|---|---|---|---|---|
| 1 | Bible translators exist; AI chatbots make things up | Brazilian translators rely on ChatGPT | Bracelet (opening) | Story, with the new photo |
| 2 | Expertise matters; a hard start makes a gift notable | Joshua struggled with language, was changed after faith, then excelled; his roles from 2019 | Languages | Joshua's new testimony (E4 to E6), short, plus the journey graphic |
| 3 | Translation is about words | Some words ("key terms") carry most of the meaning and are the hardest | Key terms (merged step) | One plain definition, a few examples |
| 4 | Dictionaries are authoritative and current | Greek dictionaries began as 1850s English gloss lists, not designed for translators | Same step | The figure (item 11) carries it |
| 5 | Ancient evidence is scarce | Tens of thousands of everyday papyri are now readable | Same step | One sentence |
| 6 | Resources are books | Listeners need a different shape and tone; memory research says stories and felt detail stick | Listeners step | Existing three-step figure, two short paragraphs |
| 7 | Resources exist in English, so the church is served | Much of the world reads in languages with few open Bible resources; Zambia made this concrete | Zambia | Existing narrative and figure |
| 8 | AI is either magic or unreliable | AI with the ancient texts and tools, checked by people, produced a real result ("witness") that changed a translation decision | Calling | Existing narrative; the result linked |
| 9 | Projects like this are vapour until shipped | A beta starts early 2027; SIL has accepted Origo (stays in `calling.p2`, not moved) | Now | One short paragraph |
| 10 | A database is the product | The goal is open dictionaries, encyclopedias and commentaries in many languages; texts, tools and works feed each other; people decide | Future, with the people-and-AI block | Existing three-part figure |

10. **Merge and trim.** `story.origin.p2` (Joshua's edited text, about 240 words) and `story.listeners.p1` merge into one step of about 120 words covering rows 3 to 5. `listeners.p2` and `p3` stay as the listeners step, trimmed about 20%. Joshua's own sentences are kept where they carry a point. Cuts are shown as a diff for his approval before they go in. Word cap: with the edits, Story is about 1,677 words against its 1,600 cap, so this step must cut at least 80 words, in the same commit, before cluster D adds anything.
11. **Figure for the key-terms point.** A small two-column graphic. Left: a dictionary entry as an 1850-style English gloss list ("witness, testimony, martyr"). Right: what a translator needs (the word in use in a papyrus letter, the sense in context, a plain-English explanation). HTML/SVG in the site's style, no inline `style` attributes (CSP).
12. **Typos in the edited text** (flagged; fixed only with approval): "angle" for "angel"; "Words like, God" has a stray comma.

### D. The Story is one long scroll (comment 7)

Root cause: `/story/` is a single page of about 1,600 words with one panel and three static figures.

13. **Journey map.** An interactive journey graphic at the top of `/story/`: a path from the bracelet to "where it is going", one station per step. The current station is highlighted, past ones filled, future ones outlined (needs `:has()`; without it, all stations show plain and still link). It replaces the existing "road" timeline figure (`story.road.fig.*`); its dates move onto the stations. SVG with classes only, no inline styles (CSP `style-src 'self'`).
14. **Click-through steps.** Each section becomes one step, shown one at a time, with Next and Back links and the map stations as links. CSS `:target` with anchors, no script, a shareable URL per step (`/story/#languages`). When no step is targeted (no hash, or another anchor), the first step shows. With no CSS it reads as today's single page. Browsers without `:has()` get the single page with the map on top.
15. **Headings that answer the reader's question.** Each step leads with the reader's question and a heading that answers it. The first-person prose beneath stays Joshua's. Drafts for Joshua to edit:
    - Why does Origo exist? "Translators deserve better than a chatbot's guess"
    - Who is building it? "A translator who once struggled with languages"
    - What is the problem? "The most important words are the hardest, and our dictionaries date from 1850"
    - Why a new kind of resource? "People remember stories, not definitions"
    - Who still lacks these resources? "Most of the church reads in languages with almost none"
    - Does it work yet? "It has already changed one translation decision"
    - Where is it now? "A beta opens in early 2027"
    - Where is it going? "Open dictionaries and encyclopedias in every language, checked by people"
    - About Joshua stays as the closing card.

    Two drafts claim more than the prose (`zambia.p4`, `future.p1` say "most of the world's languages have only a few" and "the languages people actually read"): soften "Most of the church ... almost none" and "in every language" to match, unless Joshua wants the prose raised instead.
16. **Bracelet photo.** Use `signal-2026-12-15-11-03-58-386_002.jpg` from Downloads: the bracelet is centred and sharp, the light is even, and the warm wood suits the site's orange. The base `.jpg` sits left of centre and `_003` is on cold grey. Crop to the panel's ratio around the bracelet, warm and lift shadows slightly, strip metadata, and export `bracelet-1000.jpg` and `bracelet-2000.jpg` to `public/photos/` (gitignored; uploaded to the server's protected `photos/` folder at deploy, as the home photos are). It replaces the bracelet drawing (W-02/6 placeholder); the deck's pending `story.bracelet.photo-caption` and `story.bracelet.placeholder` blocks are resolved.
17. **Consistency fix.** `story.bracelet.p4` now says Joshua served on the Spoken English Bible "from 2020 through the end of 2026"; `story.joshua.p1` still says "Since 2020 he has worked". Align it (wording for Joshua to confirm).

## Order and proof

Step 0 first (deck drift to 0). Then B (small, with a check that can fail). Then A in two parts: layout and checks (items 1 to 3), then copy (items 4 to 6, the report rewrite under a corpus claim). Then C (copy and figure), then D (structure, photo). C goes before D so the steps are built on the trimmed text.

Proof:
- `deck-to-content --check` drift 0 at every commit.
- `check-research` with the reworked side-by-side; mutations `w10-side-by-side`, the new appendix mutation and the re-cut en-notice patches all RED.
- `check-tells` with the new link rule, red before the B fix and green after.
- `copy-scan`: Story at or under 1,600; Contact and the new Voices pages under their caps.
- Figure density; `check-photo-meta.py` on the new photos.
- Words visible outside panels, before and after, for all three studies.
- Screenshots at 1360 and 390 px: each Story step, the journey map, a study page with no panel open, with one open, and after a backdrop click.

One commit per cluster. Pushed to the preview only; `live` waits for Joshua's review.

## Questions for Joshua

1. Approve the plan as written, or adjust a cluster?
2. The king-drinks report rewrite (items 5 and 6) is a corpus-side change and the largest piece. Do it in this round, or ship the page-word fixes now and the body rewrite next?
3. Story click-through: CSS-only steps on one page (recommended), or separate pages per step?
4. Question headings: show the question itself as a small kicker above each heading, or only the answering heading?

## Review record

- **Stage-6 review, revision 1** (opus, 2026-12-15): NEEDS-WORK. Six blocking findings:
  1. Comment 2 aimed at the page aside, not the report body.
  2. Hiding the panels breaks the side-by-side check (vacuous pass at 390) and the `:has()` fallback.
  3. Copy deck and drift hook missing; drift 5 blocks every push.
  4. Five of eight question headings did not answer their question.
  5. Comment 3's click-beside-to-close dropped.
  6. Argument map incomplete from row 7 on.

  Notes: word caps, voices pages need caps, `legacy-map.json`, `/preview/` prefix, re-cut en-notice patches, king-drinks body still long, `:has()` and CSP limits, photo metadata check. Claims spot-checked by hand: 61 "July" in `report.json`; the `40-content-drift.sh` hook exists.
- **Stage-6 re-review, revision 2** (opus, 2026-12-15): PASS. All six blocking findings resolved; no new blocking defect. Non-blocking notes (callout renderer flattens folded lists; backdrop links in fallback modes and Tab order; first-step default when another anchor is targeted; two overclaiming headings; deck committed in the vault before drift reads 0; row 9 source) folded in as revision 3.
