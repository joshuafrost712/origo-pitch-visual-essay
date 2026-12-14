# Plan for feedback batch 2026-12-14T16-43-14

Status: built 2026-12-14 and on the preview at `e019e90` (decisions below). Not on `live`. Source batch: `feedback/incoming/feedback-2026-12-14T16-43-14-784Z.md` (6 comments: 1 high, 5 medium).

## Clusters

The six comments fall into three groups with three different root causes.

### A. The Story undersells what Origo is for (comments 1, 4, 6; one high, two medium)

Root cause: `/story/` presents Origo as a research engine for scholars and an assistant for translators. It never says that the end product is openly licensed reference works for ordinary readers, shaped by what the Spoken English Bible and memory research taught. It also never names the three parts (texts, tools, resources).

1. New section after "Where Origo came from", heading "What translating for listeners taught me", three short paragraphs: (a) deep word studies on the Spoken English Bible showed the evidence exists but is not organized for translators or for explaining a word to an ordinary English speaker; (b) oral-preference audiences (Majority World English speakers, podcast listeners) need the same content in a different shape and tone; (c) emotion and memory research and internalization teaching show people remember stories and embodied, material detail (climate, tools, how bodies moved); with enough such detail a resource moves from difficult to life-changing and gets retold.
2. "What we hope Origo becomes" opens with "The database was never the whole dream": the dream is to hear the text as its first audience did; texts and tools work backward toward that; most people need dictionaries, encyclopedias and commentaries; the only rigorous, honest way to make them with AI is to give the AI every text and tool.
3. The three parts, with a small figure (reuse `ResourceSuite.tsx` if it fits): OmniTextus (working name) the text database; Origo's language tools (soundplay, semantic-domain maps); openly licensed resources (Bible-language dictionary, encyclopedia, conceptual-metaphor encyclopedia, encyclopedia of emotional expression). Each part feeds the others. The existing paragraph on translating resources into the languages people read stays after it.
4. Zambia figure (`AssistantParts.tsx`): add two inputs, "Exegetical tools" and "The original sources", and one clause in `story.zambia.p2` and the alt text.
5. "Who decides" block: rewrite for the everyday reader. AI now does in hours research that took hundreds or thousands of hours; the AI works with the texts and tools, people work with both, confirm best practice, and remake trusted formats (dictionaries, encyclopedias, commentaries) as new open versions; every claim still shows its source. The before/after figure stays with recaptioned labels.

Risk: `/story/` grows by about seven paragraphs. The pre-push figure-density hook may flag a gap; the three-part figure is placed to prevent that.

### B. Two stale or wrong facts (comments 3, 5; medium)

6. Comment 5, `story.calling.p1`: "The first test was a real question" becomes "After many test runs, the first major real-world use was ...". Link text unchanged.
7. Comment 3, `/under-the-hood/` Translations: the current text mixes two jobs. Rewrite to name both: the English Revision (old public-domain English of Greek works, modernized and checked against the Greek, each correction footnoted; batch reports b001 to b011 show about 1.5 million Greek words attempted, about 76 works untried), and Greek with no English at all (daily-life Greek under the fault-managed plan, still waiting). The related sentence at `essay-content.json` line 878 ("of roughly 470,000 files, about 60,000 hold some English") gets the same refresh. Every figure is re-read from the corpus reports at build, and the copy says what is published to readers versus revised and awaiting spot-check.

### C. Citations do not open on the word in English (comment 2; medium)

Root cause, measured on the built page: on `/research/akris/` every Greco-Roman panel (Strabo 16.4.12 and 13.1.64, Homer, Josephus, Quintus; 5 of 24 panels) marks the Greek word but marks nothing in the English, because these texts have no word alignment and the focus terms are applied to the Greek only. The Strabo row is also about 4,800 characters, so the English "locusts" sits far below the Greek mark.

8. In `tools/export-study.mjs`, apply the study's English focus terms (for akris: locust, locusts) to the English of unaligned texts, so both columns are highlighted.
9. For a long cited row, open on an excerpt: the sentence that holds the mark on each side, side by side, with a no-script "Show the whole section" toggle. The link then lands right on the word in Greek and English.
10. Add a check to `check-research.mjs`: every cited panel with open Greek and English must carry at least one mark on each side. Run it on all three studies (akris, martyreo, king-drinks-conquered-water).

## Order and proof

C first (code plus a check that can fail), then B, then A (copy). Proof: `check-research`, `check-tells`, figure density, the copy scan, and screenshots of `/story/` and the Strabo panel at 1360 and 390 px. One commit per cluster.

## Decisions (Joshua, 2026-12-14)

- Plan approved as written; build C, B, A in that order.
- OmniTextus is named on the Story page, marked "(working name)".
- Cluster A pushes straight to live; Joshua edits wording in place.
- The scholar-facing "Who decides" text moves to /how-it-works/ rather than being dropped.
- Word caps (asked after cluster A measured Story 1,544 of 1,300 and How it works 1,077 of 1,000): keep the new copy for now; Joshua will say what to keep or cut. Caps raised provisionally to 1,600 and 1,100 in `tools/copy-scan.mjs` (test and `w03-page-cap` padding moved to 1,700 words; still RED).
- Not promoted to `live`: Joshua reviews /preview/ first.
