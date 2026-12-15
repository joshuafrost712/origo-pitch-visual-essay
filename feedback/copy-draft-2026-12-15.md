# Copy draft: Home, For the global church, How it works

Status: draft 1, 2026-12-15, for Joshua's approval. Nothing on the site has changed. No page JSON or copy-deck file is edited until Joshua approves this text.

Source of truth: `feedback/vision-2026-12-15.md` (draft 3: claims 1 to 21, personas P1 to P5, decisions D1 to D4, section 4). Each block below names its claim where it carries one.

## How to read this draft

Each block has an id, a status and its text. The status says where the sentence came from:

- **kept**: Joshua's sentence, word for word, from the same id.
- **edited**: Joshua's sentence from the same id, with a small change. The note says what changed.
- **moved**: Joshua's sentence from another id (named), word for word unless the note says "edited".
- **new**: written for this draft.

Ids that end in `.heading` are headings. Text in [square brackets] is a note to Joshua, not page copy.

## Page map

| Nav | Route | Page | Replaces |
|---|---|---|---|
| Home | `/` | Home | Home |
| For the global church | `/church/` | new page | "For translation teams" (`/how-it-works/`) |
| See it work | `/research/` | not in this draft | Research |
| How it works | `/how-it-works/` | new content | the route's old content moves to `/church/` |
| Story | `/story/` | not in this draft | Story |
| Support | `/contact/` | not in this draft | Support and Roadmap |

The route `/how-it-works/` changes meaning. Old links to it (Story's "See how translation teams use it", any shared links) need to point to `/church/` instead.

## Home

Route `/`. The first two phone screens say what the Origo Project is, the problem, the answer, the proof, the person and the ask.

### Screen 1

`home.hero.headline` · new · claims 11, 12, 14 (10 words, the cap)
Ancient texts, tools and free resources for the global church

`home.hero.vision` · edited · claims 1, 5, 6. First sentence changed from "Origo exists to put trustworthy Bible study resources in the hands of the global church, in the languages people actually read." Second sentence kept.
The Origo Project exists to help the global church know not only what the Bible says, but what it means, in the languages people actually read. It is being built and proven first in Bible translation, where the need is sharpest and the standard is highest.

`home.hero.action` · kept
[Support Origo](/contact/)

`home.parts.fig` · figure, edited from `story.future.fig` (labels only, to fit the two-screen cap) · claims 11 to 14, 18. Three parts in a loop, with the AI assistant in the middle. How it works shows the same figure with a note under each label.
- OmniTextus (working name) (kept from `story.future.fig.texts`)
- Origo's language tools (kept from `story.future.fig.tools`)
- Free Creative Commons resources (new)
- Centre: An AI assistant reads the sources (new)

`home.intro.problem` · edited · claim 3. "most translators and pastors" became "most of the global church".
Most of what we know about the Bible and its world sits in English, in expensive academic books that most of the global church never reaches.

`home.intro.amplification` · edited · claim 4. First sentence kept, with ", and it cannot show its sources" added. The old second sentence moved to `church.forge.questions`.
AI answers fast, but from its memory of that same English scholarship, and it cannot show its sources.

### Screen 2

`home.intro.solution` · edited · claim 18. The first sentence ("Origo is a library of the ancient world's texts and a research app built on it.") is dropped; the figure now says it. In the second, "The app" became "The Origo Project's AI assistant" and "original" is dropped (two-screen cap).
The Origo Project's AI assistant reads the sources and hands back every answer with its sources attached, so anyone can check it.

`home.proof.witness` · kept · persona P2
In one real study for the Spoken English Bible, a colleague researched the Greek word for "witness" in the standard dictionaries, work that usually takes about twenty hours. Another colleague used Origo, which produced reports that took one hour to read, with evidence the dictionaries had missed. After discussing that evidence, [the team changed how it plans to translate](/research/martyreo/) "witness" across its New Testament.

`home.proof.*` (label, photo, 20 hours / 1 hour figure, outcome, three verses, credits) · kept

`home.person.joshua` · kept
Joshua Frost leads the work. He has served on the Spoken English Bible with SIL Global since 2020.

`home.person.credit` · kept
Built by Joshua Frost at SIL Global

`home.voice.quote` and `home.voice.name` · kept (verbatim quote of Marcia Suzuki)

`home.gift.line` · edited · decision D4. "launches stage 2: the core library behind free, openly licensed resources" became "buys the core library that the first free resources will be made from", because the four stages are gone. "Openly licensed" is dropped to fit the two-screen cap. The hardware clause is kept. [The amount and what it buys are unchanged. See open choice 4.]
A gift of $50,000 buys the core library that the first free resources will be made from, and AI hardware to do much of the processing locally.

`home.gift.action` · kept
[Support Origo](/contact/)

### Below the two screens

`home.forge.heading` · new · claim 6
Why it starts in Bible translation

`home.forge.body` · new · claims 6, 8, 9
Translation is where people wrestle hardest with what Scripture means and how to say it in every language. Translators ask questions that commentaries rarely answer, and those are the questions their own people need answered. So a resource good enough for a translator serves a pastor and an everyday believer at the same time. [See who it serves](/church/).

`home.chatbot.heading` · new, replaces "Why not just ask a chatbot?" · decision D2
Sources, not guesses

`home.chatbot.body` · edited · claims 4, 18. First sentence kept. The rest is new. Joshua's "It hands back sources you read for yourself" is rewritten as the third sentence, with wording from `how-it-works.design.voice`.
A chatbot reasons well, but it answers from its memory of what scholarship says, so it gives you the consensus. The Origo Project's AI assistant reads the ancient texts and the tools' analysis as it needs them, and it will draw on the resources as they are made. It shows you the words it relied on, so you can read the sources for yourself. [How it works](/how-it-works/) tells the rest.

`home.sample.fig` · figure, new · claim 18, decision D2. Below the two screens, so the screens stay under the cap. One short exchange, drawn as a chat with its sources under the answer. [Illustrative. Every sentence of the answer comes from the witness study (`martyreo.story.p3` and `p5`). Build gate: a real exchange from the app replaces it before the site goes public. See open choice 10.]
- Question: What did "witness" mean to the first readers of John's Gospel?
- Answer: In everyday Greek, the word lived in the lawcourt: people were witnesses when they signed a contract, attested a sale or confirmed a fact. In Isaiah, God puts the idols on trial and calls Israel "my witnesses". John takes up that courtroom language.
- Sources shown: John 18:37 · Isaiah 43:10 (Greek) · 40,000 documents from daily life

`home.roadmap.heading` · new, replaces "Four stages, from the scholar's desk to the church" · decision D4
Three roadmaps, one story

`home.roadmap.body` · new · claim 21. Last sentence edited from `home.stages.one` ("The milestone: Origo passes our internal testing. We are close.").
Each part has its own roadmap, and building out OmniTextus comes first, because the tools and the resources depend on it. Its first milestone is a core set of Greek texts that passes our internal testing. We are close.

`home.roadmap.who-pays` · edited from `home.stages.who-pays` · claim 20, decision D3. First sentence kept; second new; third new, replacing the subscription sentence.
Gifts fund the open resources, which will be free to all. The texts will be free too. Using the AI assistant will be a paid feature for most people, priced by region, with steep discounts by region and type of ministry.

`home.story.teaser` · kept
Joshua wears a bracelet made by Indigenous translators, a daily reminder to pray for trustworthy Bible resources in every language. [Read the story](/story/)

`home.next.call` · kept
The next step is a call with Joshua or a live demo of the app, whichever you prefer. [Support Origo](/contact/)

`home.doors.heading` · kept
Find your way in

`home.doors.church` · new, replaces `home.doors.teams`
[For the global church](/church/): what you will get, and who it is for.

`home.doors.research` · new
[See it work](/research/): real studies, with every source open.

`home.doors.how` · new
[How it works](/how-it-works/): the three parts, the AI assistant, and what comes next.

`home.doors.story` · kept
[Story](/story/): why Origo exists, and who is behind it.

`home.doors.support` · kept
[Support](/contact/): what a gift buys, and how to talk with Joshua.

`home.doors.data` · kept (moves to the footer with Data and methods)
[Data and methods](/under-the-hood/): the texts and their licences, and what we cannot measure yet.

Removed from Home: `home.stages.*` (the four stages, replaced by D4) and `home.doors.teams`.

## For the global church

Route `/church/`. New page; it takes most of the "For translation teams" copy. It opens with what readers get, then why they can trust it, then who it serves and the problems it answers. The translation-team detail is one shorter section at the end.

`church.heading` · new · claim 5
For the global church

`church.lead` · new · claims 5, 14, 20
The Origo Project plans to make free Bible study resources for the whole church: dictionaries, encyclopedias and commentaries.

### What you get

`church.suite.heading` · moved from `how-it-works.suite.heading`, edited ("a team" became "you")
Resources you can read, hear and talk with

`church.suite.lead` · moved from `how-it-works.suite.lead`, edited. "in its library" became "they rest on"; the last clause, about acquiring the library "(see the Roadmap)", moved to How it works.
AI makes a different kind of resource possible. Origo plans to make three first, each linked to the ancient texts they rest on. They are planned, not built.

`church.suite.backgrounds` · moved from `how-it-works.suite.backgrounds`
Background commentaries on each book of the Bible, for the history and culture behind a passage.

`church.suite.dictionary` · moved from `how-it-works.suite.dictionary`
A dictionary of New Testament Greek, for what a word meant to the people who used it.

`church.suite.encyclopedia` · moved from `how-it-works.suite.encyclopedia`
An encyclopedia of biblical life, for the objects, customs and places a passage takes for granted.

`church.suite.fig` · moved from `how-it-works.suite.fig` (One library of ancient texts; Read; Hear; Ask)

### Why you can trust them

`church.design.heading` · moved from `how-it-works.design.heading`
What makes them different

`church.design.traceable` · moved from `how-it-works.design.traceable`
They will point back to the original documents. Every statement will be traceable to the ancient texts it rests on. So a translator, pastor or Bible study leader will be able to go from what an expert says to reading the documents for themselves, and find cultural examples there.

`church.design.checked` · new · claims 14, 17
They will be checked by people. Each will build on the best of biblical scholarship, be tested against the ancient texts, and be reviewed before it is published.

`church.design.plain` · moved from `how-it-works.design.plain`
They will be written to be translated and understood. The language will be plain by design, so the resources translate well and make sense to someone who does not read or hear that language at a high academic level.

`church.design.voice` · moved from `how-it-works.design.voice`
They will be read, heard or asked. You will be able to read them yourself, have an AI voice read them aloud, or talk with an assistant that uses them as its main reference and quotes them directly. Unlike a general chatbot answering from memory, it will show you the words it relied on.

`church.design.open` · moved from `how-it-works.design.open`
They will be open. Creative Commons licences will let anyone translate them into other languages, use them in AI-first apps, and share them.

`church.check.heading` · moved from `how-it-works.check.heading`, edited ("before a translator acts on it" became "before anyone relies on it")
Who checks an AI answer before anyone relies on it?

`church.check.body` · moved from `how-it-works.check.body`, edited ("the research coach" became "the AI assistant"; "the model's own inference" became "its own inference")
You do, with the sources open in front of you. Every answer from the AI assistant carries citations that open the source text, and the evidence it found is kept visibly apart from its own inference.

`church.decides.body` · moved from `how-it-works.decides.body`, last two sentences only (the rest repeats `church.check.body`)
The machine does the gathering, which is the part that used to eat the week. The reading and the judgment stay with the person who has to defend the result.

`church.j1.heading` · moved from `how-it-works.j1.heading`
One word can make a world of difference

`church.j1.problem`, `church.j1.payoff`, `church.j1.outcome`, `church.j1.shot` · moved from `how-it-works.j1.*`, word for word · persona P2

### Who it serves

`church.people.heading` · new · claim 5
Who it serves

`church.people.lead` · new · claim 5
The Origo Project serves the whole global church. Here are some of the people it is for.

`church.people.translators` · new, drawn from `story.bracelet.p1` and `p3` · persona P1
**Mother-tongue translators.** In Brazil, Indigenous translators are making an oral Bible translation. They read Portuguese well, but they have very few Bible study resources in a language they understand, so for almost everything else they turn to a chatbot. They made the bracelet Joshua wears every day. [Read the story](/story/)

`church.people.teams` · new · persona P2
**Translation teams and their scholars.** The Spoken English Bible team changed how it plans to translate "witness" after an Origo study, told above.

`church.people.pastors` · new · persona P3 [place to confirm for security]
**Pastors and Bible study leaders.** In northern India, some Bible translators are also pastors. They would use the same commentaries to translate, and then to preach and teach.

`church.people.listeners` · new, drawn from `story.listeners.p2` · persona P4
**Believers who learn by listening.** The Spoken English Bible serves English speakers across the Majority World, and Americans who would rather hear than read. Many people now ask faith-based AI apps about the Bible. Origo's resources will be able to sit behind those apps, so their answers can rest on sources.

`church.people.scholars` · new · persona P5 [scholar not named; kind of research to confirm]
**Scholars doing focused research.** One biblical scholar is studying a narrow question whose evidence is scattered across many ancient texts. With Origo, that scholar can test the question against more sources than ever before.

### The problems it answers

`church.problem.heading` · moved from `how-it-works.problem.heading`
Four problems that compound

`church.problem.few` · moved from `how-it-works.problem.few`
Few resources. Most of the world's languages have only a handful of Bible dictionaries, commentaries and background studies.

`church.problem.cost` · moved from `how-it-works.problem.cost`
They cost money. The few that exist usually have to be bought.

`church.problem.language` · moved from `how-it-works.problem.language`
They are hard to understand. Most are written in academic language, and that can be a bigger barrier than the price.

`church.problem.ask` · moved from `how-it-works.problem.ask`, edited ("the team depends" became "a church or a team depends")
You cannot ask them a question. A book cannot explain itself, so a church or a team depends on an outsider, or on its most educated member, to explain everything.

`church.forge.heading` · new · claim 6
Why it starts in Bible translation

`church.forge.body` · new · claims 6, 7, 9
Translation is the forge. There people wrestle hardest with what Scripture means and how to say it in every language. Translators do not need a different kind of help from other believers. They need the same kind, and more of it. So a resource good enough for a translator serves a pastor and an everyday believer at the same time. There is no later, watered-down version.

`church.forge.questions` · new, with one sentence moved from `home.intro.amplification` · claims 8, 10
Translators also ask questions that commentaries rarely answer, and those are the questions their own people need answered. The everyday questions that churches across the non-Western majority ask have never been studied systematically. The translation movement brings decades of knowledge of what shapes meaning across languages and cultures.

`church.lwc.heading` · new, replaces "Teams working through a language of wider communication" · claim 17
In your language

`church.lwc.body` · edited from `how-it-works.lwc.body` · claims 10, 17. First sentence kept. Second sentence edited: "offer Origo's answers and its open resources in" became "translate the resources into", which drops the AI's answers in other languages; "that teams actually use" became "that churches and teams actually use", with a gloss. Third sentence new, replacing "Native speakers will refine every translation."
Today the research app works in English. The plan is to translate the resources into the languages of wider communication that churches and teams actually use: the national and regional languages that many people read. Trained translators and reviewers from the Bible translation movement, who work in those languages, will check every translation.

### For translation teams

`church.teams.heading` · new
For translation teams

`church.teams.oral` · moved from `how-it-works.amplify.body`, with a new first sentence
Translation teams share all of these needs, and they feel some of them most. Much of the world prefers to learn by hearing and talking rather than by reading. That is especially true in the communities whose languages still need a Bible translation, and among the people who translate for them. For them, a written academic resource in a second language is the hardest kind of help to use.

`church.teams.consultant` · moved from `how-it-works.consultant.heading` and `.body`, joined: the heading becomes the paragraph's opening question. The last sentence (twenty hours to one) is dropped, because the witness example above already says it.
What happens to the consultant's role? The consultant's check stays where it is. Origo does the gathering: it finds the evidence across the ancient texts and lays it out with its sources. The consultant and the team still read it and decide. What changes is the time.

`church.teams.tools` · new, drawn from `roadmap.stage3.text` (its "Some of this is partly available already" is dropped: beside "planned, not built" it reads as a contradiction)
Origo plans to bring the resources into the software translators already use, such as Paratext and oral translation recording tools, through direct connections where a platform supports them.

`church.teams.pay` · edited from `how-it-works.pay.heading` and `.model` · claim 20, decision D3. The question is kept. The answer is new, replacing "Gifts fund the open resources... The research app will be offered by subscription, and we make no promise of free access to its AI."
What does a translation team pay? The texts and the open resources will be free. Using the AI assistant will be a paid feature for most people, with prices that vary by region and steep discounts by region and type of ministry.

`church.teams.ask` · moved from `how-it-works.pay.ask`
To ask about your team's situation, write to Joshua at josh_frost@sil.org or use the [Support page](/contact/).

Moved to How it works: `how-it-works.design.models` and its figure, the "collated corpus" figure (`how-it-works.gap.fig`) and the "gathering by hand" figure (`how-it-works.decides.fig`). Dropped: `how-it-works.amplify.heading` ("Harder still for oral communities"), the "Who decides" heading and `how-it-works.decides.lead`, which `church.check.body` already covers.

## How it works

Route `/how-it-works/`. New content: one section per part, each with a simple figure, then the AI assistant, then what is built and what comes next.

`how-it-works.heading` · new
How it works

`how-it-works.lead` · new · claims 11, 14, 16, 18
The Origo Project has three parts that work together, and an AI assistant that will draw on all three. Origo builds the texts and the tools. It will make the resources with partners.

`how-it-works.parts.fig` · the same figure as `home.parts.fig`

### OmniTextus

`how-it-works.texts.heading` · new · claim 11
OmniTextus: the ancient texts

`how-it-works.texts.body` · new, drawn from `story.origin.p2` and `research-martyreo` · claims 2, 11
To know what the Bible means, a reader needs its original languages and its original world. OmniTextus (a working name) is the foundation. It gathers the ancient texts from many open sources: the Bible in its original languages, the Greek literature around it, and tens of thousands of letters, contracts and receipts from ordinary life. Each text carries the same labels, its own analysis and parallel translations.

`how-it-works.texts.search` · edited from `how-it-works.gap.fig.after-caption` (plain words for "uniform metadata, lemmas and morphology")
Every word in the original languages is tagged with its dictionary form and its grammar, and you can search the texts with a plain-language question.

`how-it-works.texts.fig` · figure, new · claim 11. Texts from many sources flow into one store, then gain three layers.
- Many sources → One set of texts → Common labels · Analysis · Parallel translations

`how-it-works.gap.fig` · kept on this route, word for word ("The way it goes now" and "With one collated corpus"). It shows what OmniTextus changes for a researcher. [Its after-caption keeps "uniform metadata, lemmas and morphology", which `how-it-works.texts.search` says in plain words. Cut that caption sentence?]

`how-it-works.texts.status` · edited from `home.stages.one` · claim 21
The first milestone is a core set of the Greek texts, with translations and descriptions we are glad to stand behind, that passes our internal testing. We are close.

### The tools

`how-it-works.tools.heading` · new · claim 12
Origo's original-language tools

`how-it-works.tools.body` · new · claim 12
Origo's tools add a layer of analysis to the texts. The artistry panel, for example, shows sound play, the structure of a passage and the fields of meaning its words belong to. The tools help a reader think more like someone who spoke the language, by comparing the biblical languages, with statistics, to well-studied modern languages.

`how-it-works.tools.shot` · figure, new · claim 12 [screenshot to choose]
The artistry panel on one passage: sound play, structure and fields of meaning, side by side with the text.

`how-it-works.tools.testable` · new · claims 13, 15
Together, the texts and the tools make research testable. The texts give far more evidence to test a question against. The tools give hard data for questions that scholars often have to settle by feel. Scholars can work with more original sources than they ever had, and AI helps them think more, not less.

`how-it-works.tools.languages` · new · claim 21, decision D4
The tools are largely built for Greek, with more to add. Tools for Hebrew and other languages will follow ideas proven in Greek, refined by scholars who specialize in those languages.

### The resources

`how-it-works.resources.heading` · new · claim 14
Creative Commons resources

`how-it-works.resources.body` · new · claim 14
Most people will use the resources: dictionaries, encyclopedias and commentaries. Each will build on the best of biblical scholarship up to the present, test it against the ancient texts, and be checked by people. A Creative Commons licence will let anyone translate and share them.

`how-it-works.resources.first` · edited from `how-it-works.suite.lead` and the three suite items
The first three are planned, not built: background commentaries on each book of the Bible, a dictionary of New Testament Greek, and an encyclopedia of biblical life. The next step is to acquire the core library of biblical scholarship they are made from.

`how-it-works.resources.later` · edited from `story.future.resources` (first person removed; Story keeps its own copy)
Later works could include encyclopedias of conceptual metaphor and of emotional expression: how people grieved or rejoiced, what their society expected of them, and the pictures they used.

`how-it-works.resources.fig` · figure, new · claim 14 [mock-up to make]
What a dictionary entry will look like: a few senses per word, each with the ancient texts it rests on.

`how-it-works.resources.partners` · new · claim 16
Origo will make the resources with partners: experts and organizations who bring their own scholarship. Origo is already seeking partnerships with several organizations, and Joshua has good working relationships with leaders of many organizations in Bible translation.

`how-it-works.resources.review` · new · claim 17
The resources will be translated into languages of wider communication, and reviewers from the Bible translation network will check each translation.

### The AI assistant

`how-it-works.ai.heading` · new · claim 18, decision D2
An AI assistant that reads the sources

`how-it-works.ai.body` · new · claim 18
A conversational AI assistant draws on the texts and the tools as it needs them, and on the resources as they are made. It does not guess from memory. It reads the sources and shows them, so every answer can be checked.

`how-it-works.ai.sample` · the same figure as `home.sample.fig`, at full size, with each source opening its text [Illustrative; replace with a real exchange.]

`how-it-works.ai.people` · edited from `story.principle.lead` and `story.principle.body` (Story keeps its own copy). "Together they can make new, openly licensed versions..." dropped.
AI can now do in hours research that used to take hundreds, even thousands, of hours. In Origo the AI works with the texts and the tools, and people work with both. People set the questions, confirm best practice and check the results.

`how-it-works.decides.fig` · kept on this route, word for word ("Gathering by hand" and "Brief, gather, synthesise")

`how-it-works.ai.models` · moved from `how-it-works.design.models`, edited ("They are designed for open models." dropped; "teams" became "users")
We are designing Origo to work with open models, as efficiently as we can, and on local computers wherever possible, so users do not have to depend on costly, energy-hungry frontier models.

`how-it-works.models.fig` · kept (frontier model in a distant data centre; an open model on the team's own computer)

### What is built and what comes next

`how-it-works.roadmap.heading` · new · decision D4
Three roadmaps, one story

`how-it-works.roadmap.body` · new · claim 21
Each part has its own roadmap. They can run somewhat on their own, but they tell one story. Building out OmniTextus comes first, because the tools and the resources depend on it.

`how-it-works.roadmap.fig` · figure, new · claim 21. Three lanes, one per part, each marked now and next.
- OmniTextus. Now: a core set of Greek texts, close to our standard. Next: more texts and more languages.
- Tools. Now: largely built for Greek. Next: Hebrew and other languages, with specialist scholars.
- Resources. Now: planned. Next: acquire the core library, then make the first three.

`how-it-works.roadmap.dates` · edited from `roadmap.dates`. "Stage 1 is close; each later stage" became "Each part".
No dates are promised. Each part is built and checked before the next one leans on it.

`how-it-works.roadmap.beta` · moved from `story.now.p1`, edited ("it" became "the first version")
A small beta group, by invitation, is expected to begin testing the first version in early 2027, and we welcome applications.

`how-it-works.pay.heading` · new · decision D3
What is free

`how-it-works.pay.body` · new · claim 20
The texts and the resources will be free. Using the AI assistant will be a paid feature for most people, with prices that vary by region and steep discounts by region and type of ministry.

`how-it-works.next.research` · new
[See it work](/research/)

`how-it-works.next.support` · new
[Support Origo](/contact/)

Not on this page: the seven steps from `roadmap.steps` (semantic roles to specialized models). See open choice 6.

## Checks

Run on 2026-12-15 on scratch deck files built from this draft. Kept figures and the moved witness example were counted from their current JSON text; alt text is not counted.

- Blocklist, retired lines and rarity figures: `tools/copy-scan.mjs --extra` against the private rules (`copy-rules.json`), once per page.
- Word counts (hero, two screens, pages) and the Home insider-term check: a scratch script that imports the scan's own `words()` and `compile()` and the rules' `home_terms`. It applies the same caps as `LIMITS` in `copy-scan.mjs`, but it is not the scan's `--deck` mode.
- Dashes, dividers and heading order: `grep` and a short script.

| Check | Cap | This draft | Result |
|---|---|---|---|
| Blocklist, retired lines, rarity figures (all three pages) | 0 hits | 0 hits | pass |
| Insider terms on Home | 0 | 0 | pass |
| Home hero headline | 10 words | 10 | pass, at the cap |
| Home screens 1 and 2 | 300 words | 298 | pass |
| Home page | 800 words | 796 | pass |
| How it works page | 1,100 words | 941 | pass |
| For the global church page | no cap yet | 1,276 | needs a cap (open choice 9) |
| Em dashes, en dashes, `---` dividers | none | none | pass |
| A heading directly after a heading | none | none | pass |

To meet the two-screen cap, the sample exchange sits below the screens, after the proof. The vision's flow put it before the proof. The forge section also comes after the proof for the same reason.

The build needs two code changes in `tools/copy-scan.mjs`: add `church` to `PAGES`, and give it a cap in `LIMITS.pages`.

## Review record

**Stage-6 review, round 1** (stage6-reviewer, opus, 2026-12-15): **NEEDS-WORK.** Rubric: fidelity FAIL, content rules PASS, factual claims FAIL, style PASS, caps PASS (method misstated), open choices partial.

Blocking findings, and what changed:

1. The sample exchange linked Acts 1:8 to Isaiah, which the study does not say. Fixed: the answer now uses only study sentences (lawcourt uses, Isaiah's trial, John), and a real exchange is a build gate (open choice 10).
2. Present tense said the AI reads resources that are not built. Fixed: the figure, `home.chatbot.body`, `how-it-works.lead` and `how-it-works.ai.body` now say it will draw on the resources as they are made.
3. The Checks table credited every row to `copy-scan --extra`. Fixed: Checks now says which tool counted what.
4. Wrong edit notes. Fixed: `home.gift.line` (note rewritten; "much of the processing locally" restored), `home.chatbot.body`, `church.lwc.body`, and "(working name)" restored in `home.parts.fig`.

Non-blocking notes, and what changed: "plans to translate" restored in `church.people.teams`; "Some of this is partly available already" dropped; "Gifts fund the texts" fixed; the repeated "read, hear and talk with" removed from `church.lead`; the dropped `amplify.heading` recorded. Raised as open choices 10 to 14: the sample exchange, Home order, the reused route, Joshua's role, and plain words. Claim 2 stays off Home (the two-screen cap); it opens `how-it-works.texts.body`.

**Stage-6 review, round 2** (stage6-reviewer, opus, 2026-12-15): **NEEDS-WORK.** All four round-1 fixes verified against the sources. One blocking finding: `how-it-works.resources.review` said in the present tense that the unbuilt resources are translated and checked. Fixed, with its neighbours: `how-it-works.resources.body`, `.resources.partners`, `.lead`, `.pay.body`, `church.lead`, `church.design.checked` and `church.teams.pay` now speak of the resources and pricing in the future tense, as Home does. Word counts change by a few words, within every cap.

**Stage-6 review, round 3** (stage6-reviewer, opus, 2026-12-15): **NEEDS-WORK.** Round-2 fixes verified; pricing agrees on all three pages. One blocking finding: `church.people.listeners` said the resources "can sit behind" AI apps. Fixed to "will be able to sit behind ... can rest on sources". Notes taken: "will be made from" in `home.gift.line` and its echo. Note left as is: `church.suite.heading` keeps "Resources you can read, hear and talk with", because its lead says "planned, not built". The round-3 fix was checked by grep, not by a fourth review round.

## Open choices for Joshua

1. **Headline.** "Ancient texts, tools and free resources for the global church" says what it is, as the Home rule asks. "Helping the global church know what the Bible means" says why, but not what, so it would break that rule unless the line under it says what.
2. **Nav label.** "For the global church" (sentence case, as the site's other labels) or "For the Global Church".
3. **Short name.** This draft says "the Origo Project" at first mention on each page and "Origo" after it. The buttons still say "Support Origo".
4. **The $50,000 ask.** It still buys the core library and AI hardware. D4 puts OmniTextus first, and the library feeds the resources. Should the ask stay as it is, or fund OmniTextus first?
5. **"AI assistant" or "AI agent".** The vision says "agent". This draft uses "AI assistant", the plainer word the site already uses.
6. **The roadmap's seven steps.** Move them to Data and methods, or drop them with the Roadmap page.
7. **The four problems.** This draft puts them in "The problems it answers" for the whole church. The vision put them in the translation-team section.
8. **Are the tools free?** D3 says the texts and resources are free and the AI is paid. It does not say whether the tools are free to use.
9. **A word cap for the new page.** It runs 1,276 words. Set the cap at 1,300, or cut to the old page's 1,100. The cut to 1,100 would drop the four problems' heading and lead, the persona for translation teams (the witness example already covers it), and the tools paragraph in the teams section.
10. **The sample AI exchange.** Ship the illustrative one (every sentence taken from the witness study) on the preview, or wait for a real exchange from the app. Either way, a real one replaces it before the site goes public.
11. **Order on Home.** To fit the two-screen cap, the sample exchange and "Why it starts in Bible translation" come after the proof. The vision put them before it. Keep this order, or raise the screen cap.
12. **Reusing `/how-it-works/`.** This draft gives the route new content and moves the old page to `/church/`. The other way: keep the old route for the church page and give How it works a new route, with a redirect.
13. **Joshua's role on Home.** Your uncommitted Story edit says you served on the Spoken English Bible "from 2020 through the end of 2026". Home still says "has served … since 2020". Update Home to match?
14. **Plain words.** "Majority World" (from Story) on the church page, and the kept caption "uniform metadata, lemmas and morphology" on How it works. Keep or plain them?
