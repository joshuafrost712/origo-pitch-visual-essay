#!/usr/bin/env node
// Origo site W-10 D1 and D2 (generalized from W-07's export-witness.mjs): the study export. The
// only reader of the Origo app; the build never calls it. Run on Joshua's machine with the app up:
//
//   node tools/export-study.mjs --slug <slug>    writes src/content/generated/research/<slug>/{report,passages,stamp}.json
//   node tools/export-study.mjs --check          re-exports every study into a temp folder and compares
//                                                (export: identical (<n> studies), or export drift: <slug>/<file>)
//   node tools/export-study.mjs --slug martyreo --compare-witness <dir>
//                                                compares with W-07's export: equal apart from `marks`
//   node tools/export-study.mjs --measure-bsb     how many BSB verses the Berean table rebuilds exactly
//
// One study per file in tools/studies/*.json (global CLAUDE.md section H: a list every study appends
// to is a serializer). It reads GET /api/research/report/<app_report> and one POST /api/view per
// distinct cited id, from http://127.0.0.1:8077 only. Private inputs come from the environment and
// the script refuses to run without them (W-00 public-repo rule): ORIGO_CORPUS (licence tiers, the
// retrieval index, the Berean table and the macula tokens, read only), ORIGO_COPY_RULES (the
// blocklist), and the study's rewrites file named by its config's rewrites_env (for martureō,
// ORIGO_WITNESS_REWRITES; this file holds no term). The app's payload is untrusted data: only
// allowlisted fields are written.
//
// Phrase marks (D2) are computed here, so the page needs no script. Original side, in order of
// preference: the words a citation quotes, else the study's focus words, else (pinned in the
// config's whole_verse_fallbacks) the whole verse. English side, NT and Hebrew Bible only: the BSB
// words the Berean interlinear table ties to each marked word, placed by walking the verse's table
// rows in BSB order against the displayed English; where the walk does not rebuild the verse, or the
// table has no English for any marked word, the English verse is shaded instead (W-10/2), never
// guessed. The macula token file is a cross-check only (mark lemma mismatches).
// Any other Greek text: the study's English term (focus.english) marks its English, labelled as a
// match by word (english_how 'term'), in a row whose original carries a word mark.
import { createHash } from 'node:crypto'
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { compile, norm } from './copy-scan.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')
const GEN = join(ROOT, 'src/content/generated/research')
const STUDIES = join(HERE, 'studies')
const APP = 'http://127.0.0.1:8077'
const CONTEXT = 3
const CHAPTER_ONLY_CAP = 7
const UNLINKED_CAP = 5
const WITHHELD_TRANSLATIONS_CAP = 3

/** Every study config, from tools/studies/*.json (generated population, never a hand list). */
export function loadStudies() {
  return readdirSync(STUDIES).filter((f) => f.endsWith('.json')).sort()
    .map((f) => ({ file: f, ...JSON.parse(readFileSync(join(STUDIES, f), 'utf8')) }))
}

function fail(msg) { console.log(msg); process.exit(1) }
function need(name) {
  const v = process.env[name]
  if (!v || !existsSync(v)) fail(`${name} not set or missing: refusing to run`)
  return v
}

// ---------- scripture references: one parser for labels, anchors and plain text ----------

const BOOKS = {
  Genesis: ['hebrew-bible', 'genesis'], Exodus: ['hebrew-bible', 'exodus'], Leviticus: ['hebrew-bible', 'leviticus'],
  Numbers: ['hebrew-bible', 'numbers'], Deuteronomy: ['hebrew-bible', 'deuteronomy'], Psalm: ['hebrew-bible', 'psalms'],
  Psalms: ['hebrew-bible', 'psalms'], Isaiah: ['hebrew-bible', 'isaiah'], Jeremiah: ['hebrew-bible', 'jeremiah'],
  Joel: ['hebrew-bible', 'joel'],
  Matthew: ['greek-nt', 'matthew'], Mark: ['greek-nt', 'mark'], Luke: ['greek-nt', 'luke'], John: ['greek-nt', 'john'],
  Acts: ['greek-nt', 'acts'], Romans: ['greek-nt', 'romans'], '1 Corinthians': ['greek-nt', '1-corinthians'],
  '2 Corinthians': ['greek-nt', '2-corinthians'], Galatians: ['greek-nt', 'galatians'], Ephesians: ['greek-nt', 'ephesians'],
  Philippians: ['greek-nt', 'philippians'], Colossians: ['greek-nt', 'colossians'],
  '1 Thessalonians': ['greek-nt', '1-thessalonians'], '2 Thessalonians': ['greek-nt', '2-thessalonians'],
  '1 Timothy': ['greek-nt', '1-timothy'], '2 Timothy': ['greek-nt', '2-timothy'], Titus: ['greek-nt', 'titus'],
  Hebrews: ['greek-nt', 'hebrews'], James: ['greek-nt', 'james'], '1 Peter': ['greek-nt', '1-peter'],
  '2 Peter': ['greek-nt', '2-peter'], '1 John': ['greek-nt', '1-john'], '2 John': ['greek-nt', '2-john'],
  '3 John': ['greek-nt', '3-john'], Jude: ['greek-nt', 'jude'], Revelation: ['greek-nt', 'revelation'],
}
// Abbreviations the report uses in prose and locators ("Heb 12:1"); each names a key of BOOKS.
const ABBR = { Gen: 'Genesis', Exod: 'Exodus', Deut: 'Deuteronomy', Ps: 'Psalms', Isa: 'Isaiah', Jer: 'Jeremiah',
  Matt: 'Matthew', Mk: 'Mark', Lk: 'Luke', Jn: 'John', Rom: 'Romans', '1 Cor': '1 Corinthians', '2 Cor': '2 Corinthians',
  Gal: 'Galatians', Eph: 'Ephesians', Phil: 'Philippians', Col: 'Colossians', '1 Thess': '1 Thessalonians',
  '2 Thess': '2 Thessalonians', '1 Tim': '1 Timothy', '2 Tim': '2 Timothy', Heb: 'Hebrews', Jas: 'James',
  '1 Pet': '1 Peter', '2 Pet': '2 Peter', Rev: 'Revelation' }
const canonical = (b) => { const k = b.replace(/\s+/g, ' ').replace(/\.$/, ''); return BOOKS[k] ? k : ABBR[k] }
const SLUG_BOOK = Object.fromEntries(Object.entries(BOOKS).reverse().map(([k, [, slug]]) => [slug, k]))
const BOOK_RE = [...Object.keys(BOOKS), ...Object.keys(ABBR)].sort((a, b) => b.length - a.length).map((b) => b.replace(/ /g, '\\s')).join('|')
const VR = String.raw`\d+(?:[-–]\d+)?(?![:\d])`
const REF = String.raw`\d+:${VR}(?:,\s?${VR})*`
// A chain: a book, its first chapter:verses, then "; 9:5" or ", 8:18" continuations that inherit the book.
// The head may be a bare chapter ("John 4; 7:37-39"): only its chapter:verse parts are linked.
// Alternative 2 is a bookless run, linked only when a book is in force (see lastBook).
// "Joel 1:4 (LXX)" names the Septuagint as "1:4 LXX" does (W-10 Part C; the martureō report has neither form in parentheses).
const PLAIN = new RegExp(String.raw`(?<![\p{L}\d])(${BOOK_RE})\.?\s((?:${REF}|\d+(?![:\d]))(?:[;,]\s?${REF})*)(\s?LXX|\s\(LXX\))?`
  + String.raw`|(?<![\p{L}\d:.§,–-])(${REF}(?:[;,]\s?${REF})*)(\s?LXX|\s\(LXX\))?`, 'gu')

export function chapterId(book, chapter) {
  const [coll, slug] = BOOKS[canonical(book)]
  return `${coll}.${slug}.${slug}-${String(chapter).padStart(2, '0')}`
}

/** "1-5, 21-29" -> ["v1".."v5","v21".."v29"] */
function verseList(spec) {
  const out = []
  for (const part of spec.split(',').map((s) => s.trim()).filter(Boolean)) {
    const [a, b] = part.split(/[-–]/).map(Number)
    for (let v = a; v <= (b || a); v++) out.push(`v${v}`)
  }
  return out
}

/** Split a chain body ("41:4; 43:10, 25; 46:4") into [{chapter, verses, text}] */
function splitChain(body) {
  const refs = []
  const re = new RegExp(REF, 'gu')
  let m
  while ((m = re.exec(body))) {
    const [ch, vs] = [m[0].slice(0, m[0].indexOf(':')), m[0].slice(m[0].indexOf(':') + 1)]
    refs.push({ chapter: Number(ch), verses: verseList(vs), text: m[0], offset: m.index })
  }
  return refs
}

/** Verses named by a label: "Isaiah 41:1-5, 21-29", "43:8-13", "Acts 1:8, 22". null when none. */
function labelVerses(label) {
  const m = new RegExp(String.raw`(?:^|\s)(\d+):(${VR}(?:,\s?${VR})*)`, 'u').exec(label)
  return m ? { chapter: Number(m[1]), verses: verseList(m[2]) } : null
}

/** "#v17-v18" -> ["v17","v18"]; "#§8" -> ["§8"]; "#v13" -> ["v13"] */
function anchorVerses(anchor) {
  const m = /^v(\d+)(?:-v(\d+))?$/.exec(anchor)
  if (m) return verseList(m[2] ? `${m[1]}-${m[2]}` : m[1])
  return [anchor]
}

const GREEK = /[Ͱ-Ͽἀ-῿]/
const HEBREW = /[֐-׿]/

/** Normalized words for the quote check: no marks, lower case, final sigma folded, no punctuation. */
export function quoteWords(s) {
  return String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ς/g, 'σ')
    .replace(/[^\p{L}\s]/gu, ' ').split(/\s+/).filter(Boolean)
}

// ---------- the licence resolver ----------

function loadLicenceTable() {
  const rows = JSON.parse(readFileSync(join(HERE, 'study-licences.json'), 'utf8')).rows
  return new Map(rows.map((r) => [r.edition, r]))
}

/**
 * One function decides the licence of one layer of one passage: {status:'open', line, source} or
 * {status:'withheld', reason}. Inputs in order: the index licence; the frontmatter licence and
 * translation_source; the frontmatter sources_used / editions, each looked up in
 * tools/study-licences.json. Unresolved is withheld, never guessed.
 */
export function licenceFor(layer, { indexLicence, frontmatter: fm }, tiers, table) {
  const tierOf = (s) => tiers.licence_strings?.[s]?.tier ?? null
  const fromTable = (edition) => {
    const row = table.get(edition)
    if (!row) return null
    if (row.withheld) return { status: 'withheld', reason: row.withheld }
    return { status: 'open', line: row.line, source: row.edition }
  }
  const su = fm.sources_used && typeof fm.sources_used === 'object' ? fm.sources_used : {}
  // W-10 Part B: an ANE edition's one licence covers its translation too (RINAP: "the project's own
  // edition, including its English translation, is released under CC BY-SA 3.0"; the TLA editors'
  // German under the snapshot's CC BY-SA 4.0). Read only from a table row that says so (covers),
  // and only for ANE files, so no other row changes meaning.
  if (layer === 'translation' && /^ANE\b/.test(String(fm.collection || ''))) {
    const row = table.get(indexLicence || fm.license)
    if (row?.covers?.includes('translation')) return fromTable(row.edition)
  }
  if (layer === 'translation') {
    const st = fm.translation_status
    if (st && !['source-provided', 'ai-generated'].includes(st)) return { status: 'withheld', reason: `translation not cleared (${st})` }
    if (su.english) return fromTable(su.english) ?? { status: 'withheld', reason: 'licence not recorded' }
    if (fm.translation_source) {
      const t = tierOf(fm.translation_source)
      if (t === 'open' || t === 'free-only') return fromTable(fm.translation_source) ?? { status: 'withheld', reason: 'licence not recorded' }
      return { status: 'withheld', reason: t === 'never' ? 'licence does not allow display' : 'licence not recorded' }
    }
    return { status: 'withheld', reason: 'licence not recorded' }
  }
  // An ANE row that names what it covers, and leaves the original out (the Mesha note: King's 1878
  // English, no Moabite), never opens the original.
  if (layer === 'original' && /^ANE\b/.test(String(fm.collection || ''))) {
    const row = table.get(indexLicence || fm.license)
    if (row?.covers && !row.covers.includes('original')) return { status: 'withheld', reason: 'licence not recorded' }
  }
  const key = layer === 'original' ? (su.greek ? 'greek' : su.mt ? 'mt' : null) : layer
  const lic = indexLicence || fm.license
  if (lic && !key) {
    const t = tierOf(lic)
    if (t === 'never') return { status: 'withheld', reason: 'licence does not allow display' }
    return fromTable(lic) ?? { status: 'withheld', reason: 'licence not recorded' }
  }
  if (key && su[key]) return fromTable(su[key]) ?? { status: 'withheld', reason: 'licence not recorded' }
  return { status: 'withheld', reason: 'licence not recorded' }
}

/** W-10 Part B: an ANE passage (the collection the corpus gives it). */
export const isAne = (p) => /^ANE\b/.test(String(p.collection || ''))

// ISO 639 codes for the ANE originals the corpus holds, for each cell's lang attribute. A language
// missing here stops the export rather than mislabel a cell.
const ANE_LANG = { akkadian: 'akk', sumerian: 'sux', moabite: 'obm', hebrew: 'hbo', aramaic: 'arc', phoenician: 'phn', egyptian: 'egy', urartian: 'xur', hittite: 'hit', ugaritic: 'uga', 'old persian': 'peo', elamite: 'elx' }
/**
 * The languages of an ANE passage: its original (frontmatter language or language_primary) and its
 * translation (English, unless the file says its only translation is the TLA editors' German).
 */
export function aneLanguages(fm, pairs = []) {
  let name = String(fm.language || fm.language_primary || '').trim()
  // A multilingual edition (Darius I's trilinguals) lists every version; the corpus splits each
  // version into its own text, so its lines name the one language shown. More than one is a stop.
  if (name.includes(',')) {
    const seen = [...new Set(pairs.map((p) => p.original?.lang).filter(Boolean))]
    if (seen.length !== 1) fail(`ANE text lists ${name} but its lines show ${seen.join(', ') || 'none'}`)
    name = seen[0]
  }
  const code = ANE_LANG[name.toLowerCase()]
  if (!code) fail(`ANE language has no code: ${name || '(none)'}`)
  const german = fm.inline_translation_english === false && (fm.inline_translation_languages || []).includes('de')
  return { original_lang: code, original_name: name.replace(/\b\w/g, (ch) => ch.toUpperCase()), translation_lang: german ? 'de' : 'en' }
}

/** The withheld reason's copy-deck id (research.withheld.<id>); an unknown reason stops the export. */
export function reasonId(reason) {
  if (reason === 'no English translation in the corpus') return 'no-translation'
  if (reason === 'no original text in the corpus') return 'no-original'
  if (reason.startsWith('translation not cleared')) return 'not-cleared'
  if (reason === 'licence does not allow display') return 'not-allowed'
  if (reason === 'licence not recorded') return 'not-recorded'
  fail(`withheld reason has no words: ${reason}`)
}

// ---------- reading the app ----------

async function getJson(path, body) {
  const url = new URL(path, APP)
  if (url.origin !== APP) fail(`refusing host: ${url.origin}`)
  const res = await fetch(url, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {})
  if (!res.ok) return { status: res.status, json: null }
  return { status: res.status, json: await res.json() }
}

async function indexLicences(corpus, ids) {
  const file = join(corpus, 'Projects/Ancient Sources Corpus/retrieval/index.jsonl')
  const want = new Set(ids)
  const out = new Map()
  if (!existsSync(file)) return out
  const rl = createInterface({ input: createReadStream(file, 'utf8'), crlfDelay: Infinity })
  for await (const line of rl) {
    const m = /"id":\s*"([^"]+)"/.exec(line)
    if (!m || !want.has(m[1])) continue
    try { out.set(m[1], JSON.parse(line).license ?? null) } catch { out.set(m[1], null) }
    if (out.size === want.size) { rl.close(); break }
  }
  return out
}

/**
 * W-10 D6 step 1: corpus paths to ids, from the retrieval indexes the app builds its own lookup
 * from (STATE["by_id"]; corpus_data.path_map is the path-keyed view). A path no index holds stays
 * unresolved. The view route also accepts a path; the export reads views by id, as W-07 does.
 */
async function pathIds(corpus, paths) {
  // The app's corpus_data.load_all_rows order: index.jsonl, then the three biblical indexes
  // (search_server/paths.py INDEX_MAIN + INDEX_BIBLICAL); path_map() keys the merged rows by path.
  const dir = join(corpus, 'Projects/Ancient Sources Corpus/retrieval')
  const files = ['index.jsonl', 'index-hebrew-bible.jsonl', 'index-greek-nt.jsonl', 'index-septuagint.jsonl'].map((f) => join(dir, f))
  const want = new Set(paths)
  const out = new Map()
  for (const file of files) {
    if (out.size === want.size || !existsSync(file)) continue
    const rl = createInterface({ input: createReadStream(file, 'utf8'), crlfDelay: Infinity })
    for await (const line of rl) {
      const m = /"path":\s*"([^"]+)"/.exec(line)
      if (!m || !want.has(m[1]) || out.has(m[1])) continue
      out.set(m[1], JSON.parse(line).id)
      if (out.size === want.size) { rl.close(); break }
    }
  }
  return out
}

/**
 * W-10 D6: an approved edition document (a dictionary entry) as the study's record. Read through
 * GET /api/editions/file (set, name) on the app, published as it stands, with three changes, each
 * counted: a path link [label](corpus:<path>#<anchor>~<terms>) becomes the export's citation token
 * with its id resolved and its ~ terms kept for the marks; any other markdown link becomes its label;
 * an image stays only when it is an inline SVG (the entry's own figure, checked for anything
 * remote), and a remote image is dropped with its caption line unless its edition has a licence row
 * (D6 step 2: none has).
 */
/**
 * W-10 Part C2 (Joshua, 2026-12-11: "hide internal notes"): the public page keeps the entry's text
 * and passages and leaves out its internal notes. study.omit names them: callouts by type (a block of
 * "> " lines opened by "> [!type]"), and whole sentences, each matched exactly once. Then every
 * study.omit.internal_words entry is searched for in what remains (case ignored); one left stops the
 * export. Prints what left, and the citations (corpus links) that leave with it: a link whose path
 * appears nowhere else in the kept text takes its passage off the page.
 */
function omitInternal(study, text) {
  const o = study.omit
  if (!o) return text
  const types = new Set(o.callouts || [])
  const removed = []
  const byType = {}
  const lines = text.split('\n')
  const out = []
  for (let i = 0; i < lines.length; i++) {
    const c = /^>\s*\[!([\w-]+)\]/.exec(lines[i])
    if (!c || !types.has(c[1])) { out.push(lines[i]); continue }
    byType[c[1]] = (byType[c[1]] || 0) + 1
    let j = i
    while (j < lines.length && lines[j].startsWith('>')) removed.push(lines[j++])
    i = j - 1
  }
  let kept = out.join('\n')
  for (const s of o.sentences || []) {
    const n = kept.split(s).length - 1
    if (n !== 1) fail(`omit sentence matched ${n} times (want 1): ${s.slice(0, 60)}`)
    removed.push(s)
    kept = kept.replace(s, '')
  }
  kept = kept.split('\n').map((l) => l.replace(/[ \t]+$/, '')).join('\n')
  // Two link forms: an edition's [label](corpus:path) and a research report's [[corpus:path...]]
  // (W-10 Part C3: martureō's omit runs on the report path too).
  const linkRe = /\[([^\]]+)\]\(corpus:([^)#\s]+)[^)]*\)/g
  const tokRe = /\[\[corpus:([^\]|#\s]+)[^\]]*\]\]/g
  const linksIn = (t) => [...[...t.matchAll(linkRe)].map((m) => ({ label: m[1], path: decodeURIComponent(m[2]) })), ...[...t.matchAll(tokRe)].map((m) => ({ label: decodeURIComponent(m[1]), path: decodeURIComponent(m[1]) }))]
  const gone = removed.flatMap(linksIn)
  const keptPaths = new Set(linksIn(kept).map((g) => g.path))
  const leaving = gone.filter((g) => !keptPaths.has(g.path))
  const callouts = Object.values(byType).reduce((a, b) => a + b, 0)
  console.log(`omitted (internal notes): callouts ${callouts} (${Object.entries(byType).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}), sentences ${(o.sentences || []).length}`)
  console.log(`citations leaving with them: ${gone.length}${gone.length ? ` (${gone.map((g) => g.label).join('; ')})` : ''}`)
  console.log(`passages leaving the page: ${leaving.length}${leaving.length ? ` (${leaving.map((g) => g.label).join('; ')})` : ''}`)
  const left = (o.internal_words || []).filter((w) => kept.toLowerCase().includes(w.toLowerCase()))
  if (left.length) fail(`internal words remain: ${left.join(', ')}`)
  console.log(`internal words: 0 of ${(o.internal_words || []).length} remain`)
  return kept
}

async function editionDoc(study, corpus, table) {
  const { set, name } = study.source
  const r = await getJson(`/api/editions/file?set=${encodeURIComponent(set)}&name=${encodeURIComponent(name)}`)
  if (!r.json || r.json.set !== set || r.json.name !== name || typeof r.json.markdown !== 'string') fail(`app edition missing: ${set}/${name}`)
  const raw = r.json.markdown
  const figures = []
  const dropped = []
  const lines = raw.split('\n')
  const kept = []
  for (let i = 0; i < lines.length; i++) {
    const img = /^!\[([^\]]*)\]\(([^)\s]+)\)\s*$/.exec(lines[i].trim())
    if (!img) { kept.push(lines[i]); continue }
    const [, alt, src] = img
    if (/^data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+$/.test(src)) {
      const svg = Buffer.from(src.slice(src.indexOf(',') + 1), 'base64').toString('utf8')
      if (/<script|<foreignObject|\bon\w+\s*=|(?:href|src)\s*=\s*["'](?!#)|url\(\s*["']?(?!#)/i.test(svg)) fail(`figure refused (script, handler or outside reference): ${alt}`)
      figures.push({ alt, src })
      kept.push(`⟦f${figures.length}⟧`)
      continue
    }
    const licensed = table.get(src)
    if (licensed && !licensed.withheld) fail(`remote image with a licence row: build its local copy first (${src})`)
    dropped.push(src)
    // The caption line that credits the dropped image ("*Locust Swarm (UBS Images)*") leaves with it.
    let j = i + 1
    while (j < lines.length && !lines[j].trim()) j++
    if (j < lines.length && /^\*[^*].*\*$/.test(lines[j].trim())) i = j
  }
  let body = omitInternal(study, kept.join('\n')).replace(/\n{3,}/g, '\n\n')
  const links = [...body.matchAll(/\[([^\]]+)\]\(corpus:([^)#\s]+)(?:#([^)\s]*))?\)/g)]
  const ids = await pathIds(corpus, links.map((l) => decodeURIComponent(l[2])))
  const unresolved = []
  body = body.replace(/\[([^\]]+)\]\(corpus:([^)#\s]+)(?:#([^)\s]*))?\)/g, (_, label, p, frag = '') => {
    const id = ids.get(decodeURIComponent(p))
    if (!id) { unresolved.push(decodeURIComponent(p)); return label }
    const t = frag.indexOf('~')
    const anchor = t >= 0 ? frag.slice(0, t) : frag
    const terms = t >= 0 ? frag.slice(t + 1) : ''
    if (/[|\]]/.test(label + terms)) fail(`link label or terms carry a token character: ${label}`)
    return `[[corpus:${id}${anchor ? `#${anchor}` : ''}|${label}|${terms ? `~${terms}` : ''}]]`
  })
  let flattened = 0
  body = body.replace(/(?<!!)\[([^\]]+)\]\((?!corpus:)[^)\s]+\)/g, (_, label) => { flattened++; return label })
  console.log(`edition: ${set}/${name} via /api/editions/file`)
  console.log(`edition links: ${links.length} (resolved ${links.length - unresolved.length}, unresolved ${unresolved.length})`)
  for (const u of unresolved) console.log(`unresolved path: ${u}`)
  console.log(`links flattened to their label: ${flattened}`)
  console.log(`figures kept (inline svg): ${figures.length}`)
  console.log(`remote images: dropped ${dropped.length}, kept 0`)
  for (const d of dropped) console.log(`image dropped (licence not recorded): ${d}`)
  if (unresolved.length) fail(`unresolved citation: ${unresolved.join('; ')}`)
  return { raw, title: r.json.title, body, figures }
}

// ---------- the lexicon rewrite ----------

function rewriteLexicon(body, rules, rewrites) {
  const scope = [...rules.blocklist.filter((e) => !e.allowed && !e.human_check && (e.term != null || e.pattern != null)).map((e, i) => ({ re: compile(e), id: `b${i}` })),
    ...rewrites.post_check.map((t, i) => ({ re: compile({ term: t }), id: `p${i}` }))]
  const spans = (text) => {
    const t = norm(text)
    const s = []
    for (const r of scope) { r.re.lastIndex = 0; let m; while ((m = r.re.exec(t))) s.push([m.index, m.index + m[0].length, r.id]) }
    s.sort((a, b) => a[0] - b[0] || b[1] - a[1])
    const merged = []
    for (const x of s) { const l = merged.at(-1); if (l && x[0] < l[1]) l[1] = Math.max(l[1], x[1]); else merged.push([...x]) }
    return merged
  }
  const recount = spans(body).length
  let n = 0
  let out = body
  for (const { find, replace } of rewrites.rewrites) {
    let i = out.indexOf(find)
    while (i >= 0) {
      const inside = spans(find).length
      if (!inside) fail('lexicon rewrite matched no term')
      n += inside
      out = out.slice(0, i) + replace + out.slice(i + find.length)
      i = out.indexOf(find, i + replace.length)
    }
  }
  const left = spans(out)
  if (left.length) fail(`lexicon remains: ${[...new Set(left.map((x) => x[2]))].join(', ')}`)
  if (n !== recount) fail(`lexicon count: rewrote ${n}, recount ${recount}`)
  return { body: out, n }
}

// ---------- phrase marks (W-10 D2) ----------

/** One word for matching: no marks, lower case, final sigma folded, letters only. */
export const normWord = (s) => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ς/g, 'σ').replace(/[^\p{L}]/gu, '')
/**
 * A word's form for the focus list: Hebrew keeps its vowel points and drops only cantillation,
 * meteg, paseq and maqaf, so עֵד "witness" never matches עַד "until"; Greek is normWord.
 */
export const formKey = (s) => /[\u05D0-\u05EA]/.test(s)
  ? String(s).normalize('NFD').replace(/[\u0591-\u05AF\u05BD\u05BE\u05C0\u05C3]/g, '').replace(/[^\u05B0-\u05C7\u05D0-\u05EA]/g, '')
  : normWord(s)
/** The words of a displayed text with their character spans (UTF-16 offsets, as the page slices). */
export function tokens(text) {
  const out = []
  for (const m of String(text).matchAll(/[\p{L}\p{M}]+/gu)) {
    const w = normWord(m[0])
    if (w) out.push({ s: m.index, e: m.index + m[0].length, w, f: formKey(m[0]) })
  }
  return out
}

/**
 * D2's form list from focus.lemmas: every attested surface of those lemmas in the macula token
 * file, a word being all the rows that share one ref (Hebrew prefixes and suffixes are rows of
 * their own). The list is matched on the displayed text itself; macula never places a mark.
 */
async function focusForms(file, lemmas) {
  const want = new Set(lemmas.map((l) => l.normalize('NFC')))
  const forms = new Set()
  if (!want.size || !existsSync(file)) return forms
  let ref = null
  let rows = []
  const flush = () => { if (rows.some((r) => want.has(String(r.lemma).normalize('NFC')))) forms.add(formKey(rows.map((r) => r.surface).join(''))) }
  const rl = createInterface({ input: createReadStream(file, 'utf8'), crlfDelay: Infinity })
  for await (const line of rl) {
    const m = /"ref":\s*"([^"]+)"/.exec(line)
    if (!m) continue
    if (m[1] !== ref) { flush(); ref = m[1]; rows = [] }
    rows.push(JSON.parse(line))
  }
  flush()
  return forms
}
const bookKey = (s) => { const k = String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); return { psalm: 'psalms', songofsolomon: 'songofsongs' }[k] || k }
const PLACEHOLDER = new Set(['-', 'vvv', '. . .', '…', '...'])

/**
 * Stream the Berean interlinear table (BSB versification). VerseId sits only on a verse's first
 * row and is carried forward. Rows stay in file order, which is BSB English order. Language decides
 * the sort column: Greek rows carry Heb Sort 999999, and Heb Sort can be fractional (corpus probe
 * scripts/qc/probe_bsb_alignment.py). want: Set of "<bookKey> <ch>:<v>", or null for every verse.
 */
async function loadBsbTable(file, want) {
  const verses = new Map()
  let cur = null
  let head = null
  const rl = createInterface({ input: createReadStream(file, 'utf8'), crlfDelay: Infinity })
  for await (const line of rl) {
    const f = line.split('\t')
    if (!head) { head = f.map((x) => x.replace(/^﻿/, '')); continue }
    const at = (name) => f[head.indexOf(name)] ?? ''
    const vid = at('VerseId').trim()
    if (vid) {
      const m = /^(.*\S)\s+(\d+):(\d+)$/.exec(vid)
      cur = m ? `${bookKey(m[1])} ${Number(m[2])}:${Number(m[3])}` : null
    }
    if (!cur || (want && !want.has(cur))) continue
    if (!verses.has(cur)) verses.set(cur, [])
    const lang = at('Language')
    verses.get(cur).push({
      lang,
      sort: lang === 'Greek' ? Number(at('Greek Sort')) : parseFloat(at('Heb Sort')),
      surface: f[5] ?? '',
      english: at(' BSB version ').trim(),
    })
  }
  return verses
}

/**
 * Rebuild one verse's English from its table rows, by position: each row's words must appear at the
 * cursor, with only spaces and punctuation between them, and every word of the verse must be used.
 * A bracketed supplied word ("[His]") is matched when the text carries it and skipped when it does
 * not. Returns the rows with their spans, or null when the walk does not rebuild the verse.
 */
export function walkVerse(rows, text) {
  const isWord = (ch) => /[\p{L}\p{N}]/u.test(ch)
  let cur = 0
  const out = []
  const skip = () => { while (cur < text.length && !isWord(text[cur])) cur++ }
  for (const r of rows) {
    const en = r.english
    const span = { row: r, s: null, e: null }
    out.push(span)
    if (!en || PLACEHOLDER.has(en)) continue
    for (const piece of en.match(/\[[^\]]*\]|[^\s[\]]+/g) || []) {
      const supplied = piece.startsWith('[')
      for (const word of piece.replace(/[[\]]/g, '').split(/\s+/).filter(Boolean)) {
        const core = word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
        if (!core) continue
        const save = cur
        skip()
        if (text.startsWith(core, cur) && !isWord(text[cur + core.length] || ' ')) {
          if (span.s === null) span.s = cur
          cur += core.length
          span.e = cur
        } else if (supplied) cur = save
        else return null
      }
    }
  }
  skip()
  return cur === text.length ? out : null
}

/** macula tokens for the wanted verses, grouped by word ref (Hebrew prefixes are separate rows). */
async function loadMacula(file, want) {
  const out = new Map()
  if (!existsSync(file)) return out
  const rl = createInterface({ input: createReadStream(file, 'utf8'), crlfDelay: Infinity })
  for await (const line of rl) {
    const m = /"book_name":\s*"([^"]+)",\s*"chapter":\s*(\d+),\s*"verse":\s*(\d+)/.exec(line)
    if (!m) continue
    const key = `${bookKey(m[1])} ${Number(m[2])}:${Number(m[3])}`
    if (!want.has(key)) continue
    const row = JSON.parse(line)
    if (!out.has(key)) out.set(key, new Map())
    const words = out.get(key)
    if (!words.has(row.ref)) words.set(row.ref, { surface: '', lemmas: [] })
    const w = words.get(row.ref)
    w.surface += row.surface ?? '' // an elided article is a row with surface null (EXO 10:12!10)
    w.lemmas.push(row.lemma)
  }
  return new Map([...out].map(([k, words]) => [k, [...words.values()].map((w) => ({ w: normWord(w.surface), lemmas: w.lemmas.map(normWord) }))]))
}

/** The k-th item of list whose .w equals w (k counted from 0), or null. */
const nth = (list, w, k) => { let i = -1; for (const x of list) if (x.w === w && ++i === k) return x; return null }
/** Occurrence index of token t among tokens with the same word, in reading order. */
const occurrence = (toks, t) => toks.filter((x) => x.w === t.w && x.s < t.s).length

// ---------- the export ----------

const sha = (s) => createHash('sha256').update(s).digest('hex')
const sortKeys = (x) => Array.isArray(x) ? x.map(sortKeys)
  : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, sortKeys(x[k])])) : x
const dump = (x) => `${JSON.stringify(sortKeys(x), null, 2)}\n`

async function exportTo(study, outDir) {
  const corpus = need('ORIGO_CORPUS')
  const rules = JSON.parse(readFileSync(need('ORIGO_COPY_RULES'), 'utf8'))
  const rewrites = study.rewrites_env ? JSON.parse(readFileSync(need(study.rewrites_env), 'utf8')) : { rewrites: [], post_check: [] }
  const tiers = JSON.parse(readFileSync(join(corpus, 'Projects/Ancient Sources Corpus/MANIFEST/licence-tiers.json'), 'utf8'))
  const table = loadLicenceTable()
  const unlinked = study.unlinked || []
  if (unlinked.length > UNLINKED_CAP) fail('unlinked over cap')
  const focusRe = study.focus?.regex ? new RegExp(study.focus.regex, 'u') : null
  const FOCUS = { test: (s) => !!focusRe && focusRe.test(String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()) }

  // The record: a research report (GET /api/research/report/<app_report>) or, for an edition
  // document such as a dictionary entry (W-10 D6), GET /api/editions/file. Both from 8077 only.
  const edition = study.source?.kind === 'edition' ? await editionDoc(study, corpus, table) : null
  const rep = edition ? { json: { title: edition.title } } : await getJson(`/api/research/report/${study.app_report}`)
  if (!edition && (!rep.json || rep.json.slug !== study.app_report)) fail(`app report missing or not ${study.app_report}`)
  const raw = edition ? edition.raw : String(rep.json.markdown || '')
  const fmEnd = !edition && raw.startsWith('---\n') ? raw.indexOf('\n---\n', 4) : -1
  const fmText = fmEnd > 0 ? raw.slice(4, fmEnd) : ''
  const field = (k) => { const m = new RegExp(`^${k}:\\s*(.*)$`, 'm').exec(fmText); return m ? m[1].trim().replace(/^['"]|['"]$/g, '') : null }
  let body = edition ? edition.body : fmEnd > 0 ? raw.slice(fmEnd + 5) : raw
  if (study.cut_at) {
    const cut = body.search(new RegExp(`^${study.cut_at.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'm'))
    if (cut < 0) fail(`no ${study.cut_at} heading to cut at`)
    body = body.slice(0, cut).trimEnd() + '\n'
    console.log('references: omitted')
  }
  // W-10 Part C3 (Joshua, 2026-12-11): a research report's internal words leave as an entry's do.
  // (An edition's omit already ran in editionDoc, before its links were read.)
  if (!edition && study.omit) body = omitInternal(study, body)

  const lex = rewriteLexicon(body, rules, rewrites)
  body = lex.body
  console.log(`lexicon rewrites: ${lex.n}`)

  // Off-disk tokens left outside the rewrites become plain text (their label), never links.
  body = body.replace(/\[\[offdisk:([^\]|]*)(?:\|[^\]]*)?\]\]/g, (_, l) => l)

  // Citations in reading order: corpus links and plain-text references, one numbering.
  const cites = []
  const pieces = []
  const tokenRe = /\[\[corpus:([^\]]*)\]\]/g
  let last = 0
  let m
  // The book in force for bookless references ("(5:33)", "43:9-12"): the last book named by a
  // citation or a reference in the same paragraph. A blank line or a heading clears it.
  let lastBook = null
  const plainRefs = (text) => {
    let out = ''
    for (const line of text.split(/(\n)/)) {
      if (line === '') { lastBook = null; continue }
      if (line === '\n') { out += line; continue }
      if (/^#{1,6}\s/.test(line)) { lastBook = null; out += line; continue }
      let l = 0
      let seg = ''
      PLAIN.lastIndex = 0
      let c
      while ((c = PLAIN.exec(line))) {
        seg += line.slice(l, c.index)
        if (c[1]) {
          const book = canonical(c[1])
          lastBook = book
          const lxx = !!c[3]
          const bodyStart = c.index + c[1].length + 1
          let cursor = c.index
          splitChain(c[2]).forEach((r) => {
            const start = bodyStart + r.offset
            const end = start + r.text.length
            const labelStart = r.offset === 0 ? c.index : start
            seg += line.slice(cursor, labelStart)
            const label = line.slice(labelStart, end)
            const n = cites.length + 1
            cites.push({ n, kind: 'plain', book, chapter: r.chapter, verses: r.verses, label, lxx })
            seg += `⟦c${n}⟧${label}⟦/c⟧`
            cursor = end
          })
          seg += line.slice(cursor, c.index + c[0].length)
        } else if (lastBook) {
          // A bookless chapter:verse run, chained like a book's ("41:22-23; 46:9-11").
          let cursor = c.index
          splitChain(c[4]).forEach((r) => {
            const start = c.index + r.offset
            const end = start + r.text.length
            seg += line.slice(cursor, start)
            const label = line.slice(start, end)
            const n = cites.length + 1
            cites.push({ n, kind: 'plain', book: lastBook, chapter: r.chapter, verses: r.verses, label, lxx: !!c[5], inferred: true })
            seg += `⟦c${n}⟧${label}⟦/c⟧`
            cursor = end
          })
          seg += line.slice(cursor, c.index + c[0].length)
        } else seg += c[0]
        l = c.index + c[0].length
      }
      out += seg + line.slice(l)
    }
    return out
  }
  while ((m = tokenRe.exec(body))) {
    pieces.push(plainRefs(body.slice(last, m.index)))
    const [idAnchor, label = '', focusField = ''] = m[1].split('|')
    const [id, anchor = ''] = idAnchor.split('#')
    const n = cites.length + 1
    // "~ἀκρι,locust" (an edition's focus terms, W-10 D6) is not a W-07 quote: kept apart as terms.
    const terms = focusField.startsWith('~') ? focusField.slice(1).split(',').map((s) => s.trim()).filter(Boolean) : null
    const focus = terms ? '' : focusField
    cites.push({ n, kind: 'link', id, anchor, label, focus, terms })
    const named = new RegExp(String.raw`^(${BOOK_RE})\s\d`, 'u').exec(label)
    lastBook = named ? canonical(named[1]) : SLUG_BOOK[id.split('.')[1]] ?? (id.startsWith('secondary-literature.') ? lastBook : null)
    pieces.push(`⟦c${n}⟧${label || id}⟦/c⟧`)
    last = m.index + m[0].length
  }
  pieces.push(plainRefs(body.slice(last)))
  body = pieces.join('')

  // Resolve ids for plain references; fetch every distinct id once.
  for (const c of cites) if (c.kind === 'plain') c.id = chapterId(c.book, c.chapter)
  const ids = [...new Set(cites.map((c) => c.id))]
  const views = new Map()
  for (const id of ids) {
    const v = await getJson('/api/view', { id })
    views.set(id, v.json && Array.isArray(v.json.pairs) ? v.json : null)
  }
  const idx = await indexLicences(corpus, ids.filter((id) => views.get(id)))

  // Verses, layer and the quote check for every citation.
  const unresolved = []
  const kept = []
  const chapterOnly = []
  for (const c of cites) {
    const v = views.get(c.id)
    const coll = c.id.split('.')[0]
    if (!v) { unresolved.push(c); continue }
    const fm = v.frontmatter || {}
    const isHeb = coll === 'hebrew-bible'
    const quoted = c.kind === 'link' && (GREEK.test(c.label) || GREEK.test(c.focus) || HEBREW.test(c.label))
    const quotesGreek = c.kind === 'link' && (GREEK.test(c.label) || GREEK.test(c.focus))
    c.layer = isHeb && (quotesGreek || /LXX/.test(c.label) || c.lxx) ? 'lxx' : 'original'
    const loci = v.pairs.map((p) => String(p.locus))
    let verses = null
    if (c.kind === 'plain') verses = c.verses
    else if (c.anchor) verses = anchorVerses(c.anchor)
    else {
      const lv = labelVerses(c.label)
      if (lv) {
        const chap = Number(fm.chapter ?? /-(\d+)$/.exec(c.id)?.[1])
        if (chap && lv.chapter !== chap) { unresolved.push(c); continue }
        verses = lv.verses
      }
    }
    if (coll === 'secondary-literature') {
      c.verses = verses || []
      c.layer = null
      kept.push(c)
      continue
    }
    if (!verses) {
      const text = (p) => c.layer === 'lxx' ? (p.extra || []).find((e) => e.lang === 'lxx')?.text || '' : p.original?.text || ''
      const origTerms = (c.terms || []).filter((t) => GREEK.test(t) || HEBREW.test(t)).map(normWord)
      if (origTerms.length) {
        // An edition link with no anchor (P.Oslo 3.111 "#~Ἀκρίδος"): the lines that carry its term.
        verses = v.pairs.filter((p) => tokens(text(p)).some((t) => origTerms.some((o) => t.w.startsWith(o)))).map((p) => String(p.locus)).slice(0, CHAPTER_ONLY_CAP)
      } else {
        if (isHeb) c.layer = 'lxx'
        verses = v.pairs.filter((p) => FOCUS.test(text(p))).map((p) => String(p.locus)).slice(0, CHAPTER_ONLY_CAP)
      }
      chapterOnly.push({ n: c.n, label: c.label, verses })
    }
    const missing = verses.filter((x) => !loci.includes(x))
    if (!verses.length || missing.length) { unresolved.push(c); continue }
    c.verses = verses
    if (quoted) {
      const layerText = v.pairs.filter((p) => verses.includes(String(p.locus)))
        .map((p) => c.layer === 'lxx' ? (p.extra || []).find((e) => e.lang === 'lxx')?.text || '' : p.original?.text || '').join(' ')
      const have = new Set(quoteWords(layerText))
      const src = GREEK.test(c.label) || HEBREW.test(c.label) ? c.label : c.focus
      const q = quoteWords(src.split(/\.\.\.|…/).join(' '))
      const miss = q.filter((w) => !have.has(w))
      if (miss.length) { if (process.env.STUDY_DEBUG) console.log(c.label, c.verses, miss); fail(`layer mismatch: ${c.n}`) }
    }
    kept.push(c)
  }
  const realUnresolved = []
  for (const c of unresolved) {
    const listed = c.kind === 'plain' && unlinked.find((u) => u.label === c.label && u.reason)
    if (listed) c.unlinked = listed.reason
    else realUnresolved.push(c)
  }
  if (realUnresolved.length) fail(`unresolved citation: ${realUnresolved.map((c) => c.label).join('; ')}`)

  // Unlinked plain references go back to plain text in the body.
  for (const c of unresolved) body = body.replace(`⟦c${c.n}⟧${c.label}⟦/c⟧`, c.label)
  // Renumber the kept citations densely, in reading order.
  const renum = new Map(kept.map((c, i) => [c.n, i + 1]))
  body = body.replace(/⟦c(\d+)⟧/g, (_, n) => `⟦c${renum.get(Number(n))}⟧`)

  // Passages: the cited verses with three either side, and their licences.
  const windows = (study.windows || []).map((w) => ({ ...w, used: false }))
  const passages = {}
  let withheldOriginals = 0
  const noOriginal = []
  const withheldTranslations = []
  for (const id of [...new Set(kept.map((c) => c.id))]) {
    const v = views.get(id)
    const fm = v.frontmatter || {}
    const coll = id.split('.')[0]
    const meta = { indexLicence: idx.get(id) ?? null, frontmatter: fm }
    const base = { id, collection: String(fm.collection || coll), work: String(fm.work || ''), chapter: fm.chapter ?? null }
    // W-10 Part B: an ANE passage names its own languages (the reader otherwise assumes Greek or
    // Hebrew beside English). Written only for ANE, so the Bible and Greek studies' exports are unchanged.
    if (isAne(base)) Object.assign(base, aneLanguages(fm, v.pairs || []))
    if (coll === 'secondary-literature') {
      passages[id] = { ...base, author: String(fm.author || ''), year: fm.year ?? null, metadata_only: true, pairs: [], licences: {}, edition: null }
      continue
    }
    const want = new Set()
    for (const c of kept.filter((k) => k.id === id)) {
      for (const x of c.verses) {
        const i = v.pairs.findIndex((p) => String(p.locus) === x)
        // W-10 Part C4 (Joshua, 2026-12-14): a study may widen one cited row's window back to an
        // earlier row (study.windows), when the corpus files the row's English under an earlier
        // heading (Josephus, Jewish War 4.536: Whiston's sentence sits under §529). Only that
        // window starts earlier; every other keeps CONTEXT rows either side.
        const w = windows.find((x2) => x2.id === id && x2.locus === x)
        let from = Math.max(0, i - CONTEXT)
        if (w) {
          const k = v.pairs.findIndex((p) => String(p.locus) === w.from)
          if (k < 0 || k >= i) fail(`window: ${id} ${x} from ${w.from} (row not found, or not before the cited row)`)
          if (k < from) from = k
          w.used = true
          c.window_from = w.from
        }
        for (let j = from; j <= Math.min(v.pairs.length - 1, i + CONTEXT); j++) want.add(j)
      }
    }
    const licences = { original: licenceFor('original', meta, tiers, table), translation: licenceFor('translation', meta, tiers, table) }
    const hasLxx = v.pairs.some((p) => (p.extra || []).some((e) => e.lang === 'lxx'))
    if (hasLxx) licences.lxx = licenceFor('lxx', meta, tiers, table)
    // W-10 Part C2 (Joshua, 2026-12-11): a text with no English in the corpus says so, not "not
    // cleared" or "not recorded". The evidence is the frontmatter's translation_status none, or no
    // English text in any of the text's rows (Quintus has no translation_status field and no English).
    // reason_id picks the page's words from the copy deck (research.withheld.<id>).
    // W-10 Part B (signing review): a text with no English row says so even under an open licence
    // row, so a licence never stands over an empty column.
    if (!v.pairs.some((p) => p.translation?.text) || (licences.translation.status !== 'open' && meta.frontmatter?.translation_status === 'none')) {
      licences.translation = { status: 'withheld', reason: 'no English translation in the corpus' }
    }
    // W-10 Part B: the same for the original. A text none of whose rows holds original-language text
    // (the Mesha Stele note) withholds nothing by licence; it says so, and it is counted apart from
    // the withheld-originals bound, which guards licence gaps. Each study lists its own such texts
    // (no_original), and any other stops the export.
    if (!v.pairs.some((p) => p.original?.text)) {
      licences.original = { status: 'withheld', reason: 'no original text in the corpus' }
      noOriginal.push(id)
    }
    for (const l of Object.values(licences)) if (l.status !== 'open') l.reason_id = reasonId(l.reason)
    if (licences.original.status !== 'open' && licences.original.reason_id !== 'no-original') { withheldOriginals++; console.log(`withheld original: ${id} (${licences.original.reason})`) }
    if (licences.translation.status !== 'open') withheldTranslations.push(`${id} (${licences.translation.reason})`)
    const open = (k) => licences[k]?.status === 'open'
    passages[id] = {
      ...base,
      edition: open('original') ? licences.original.source : null,
      licences,
      pairs: [...want].sort((a, b) => a - b).map((j) => {
        const p = v.pairs[j]
        const lxx = (p.extra || []).find((e) => e.lang === 'lxx')?.text ?? null
        return {
          locus: String(p.locus),
          original: open('original') ? p.original?.text ?? null : null,
          translation: open('translation') ? p.translation?.text ?? null : null,
          ...(hasLxx ? { lxx: open('lxx') ? lxx : null } : {}),
        }
      }),
    }
  }

  // ---------- phrase marks (D2) ----------
  const bibleColl = (id) => ['greek-nt', 'hebrew-bible'].includes(id.split('.')[0])
  const vkey = (p, locus) => `${bookKey(p.work)} ${Number(p.chapter)}:${num(locus)}`
  const num = (locus) => Number((/\d+/.exec(String(locus)) || ['NaN'])[0])
  const wantVerses = new Set()
  for (const c of kept) if (bibleColl(c.id) && c.layer !== null) for (const x of c.verses) wantVerses.add(vkey(passages[c.id], x))
  const bsb = await loadBsbTable(join(corpus, 'Projects/Ancient Sources Corpus/_raw-sources/bsb_tables.tsv'), wantVerses)
  const macula = await loadMacula(join(corpus, 'Projects/Ancient Sources Corpus/retrieval/index-macula-tokens.jsonl'), wantVerses)
  const focusLemmas = new Set((study.focus?.lemmas || []).map(normWord))
  const forms = await focusForms(join(corpus, 'Projects/Ancient Sources Corpus/retrieval/index-macula-tokens.jsonl'), study.focus?.lemmas || [])
  console.log(`focus forms: ${forms.size} from ${focusLemmas.size} lemmas`)
  const enFocusRe = study.focus?.english ? new RegExp(study.focus.english, 'u') : null
  const counts = { withText: 0, phrase: 0, wholeVerse: [], aligned: 0, shaded: 0, none: 0, line: 0, term: 0, aneEmpty: [] }
  const shadeList = []
  const lemmaMismatch = []
  const partial = []
  const termNotes = []
  const byTable = new Set()
  for (const c of kept) {
    const p = passages[c.id]
    if (p.metadata_only || c.layer === null) { c.marks = null; continue }
    counts.withText++
    // W-10 D2 step 3 (Part B): ANE texts are paired by line (Akkadian | English) or, for the
    // Wikipedia-extract and TLA files, held as prose paragraphs. Neither has a smaller grain, so the
    // cited line or paragraph is marked in every column the page shows ('line'), never a word.
    // Counted apart from whole-verse fallbacks: it is the rule for these texts, not a fallback.
    if (isAne(p)) {
      const marks = {}
      for (const locus of c.verses) {
        const pair = p.pairs.find((x) => x.locus === locus)
        marks[locus] = { original: pair?.original ? 'line' : null, english: pair?.translation ? 'line' : null }
      }
      c.marks = marks
      if (Object.values(marks).some((m) => m.original || m.english)) counts.line++
      else counts.aneEmpty.push(c.n)
      continue
    }
    const layerText = (locus) => p.pairs.find((x) => x.locus === locus)?.[c.layer] ?? ''
    const quoted = c.kind === 'link' && (GREEK.test(c.label) || GREEK.test(c.focus) || HEBREW.test(c.label))
    // Original side: tokens of every cited verse in the cited layer, in reading order.
    const toks = c.verses.flatMap((locus) => tokens(layerText(locus)).map((t) => ({ ...t, locus })))
    const picked = new Set()
    let how = 'focus'
    if (quoted) {
      how = 'quote'
      const src = GREEK.test(c.label) || HEBREW.test(c.label) ? c.label : c.focus
      for (const seg of src.split(/\.\.\.|…/)) {
        const q = quoteWords(seg)
        if (!q.length) continue
        let at = -1
        for (let i = 0; i + q.length <= toks.length && at < 0; i++) if (q.every((w, j) => toks[i + j].w === w)) at = i
        if (at >= 0) q.forEach((_, j) => picked.add(at + j))
        else for (const w of q) { const i = toks.findIndex((t, k) => t.w === w && !picked.has(k)); if (i >= 0) picked.add(i) }
      }
    } else if (c.terms) {
      // W-10 D6: an edition link's ~ terms are its phrase marks (D2 step 1). A term in the
      // original's script marks the displayed words it begins, as the entry wrote it ("ἀκρι").
      // An English term on Bible text goes back through the Berean table: a row whose BSB words
      // carry the term marks its original word (so the English marks below come from the same
      // rows). Non-biblical text has no alignment, so an English-only term falls back to the
      // study's focus (D2 step 2), and the export says so.
      how = 'terms'
      const isTermOrig = (t) => GREEK.test(t) || HEBREW.test(t)
      const origTerms = c.terms.filter(isTermOrig).map(normWord)
      const enTerms = c.terms.filter((t) => !isTermOrig(t)).map((t) => t.toLowerCase())
      for (const o of origTerms) {
        let hit = false
        toks.forEach((t, i) => { if (t.w.startsWith(o)) { picked.add(i); hit = true } })
        if (!hit) termNotes.push(`${c.n} term not in the cited original: ${o}`)
      }
      if (!origTerms.length && enTerms.length && bibleColl(c.id) && c.layer === 'original') {
        byTable.add(c.n)
        for (const locus of c.verses) {
          const en = p.pairs.find((x) => x.locus === locus)?.translation
          const rows = bsb.get(vkey(p, locus))
          const walked = rows && en != null ? walkVerse(rows, en) : null
          if (!walked) { termNotes.push(`${c.n} ${locus}: the table does not rebuild this verse; English term not placed`); continue }
          const isOrig = (lang) => (p.collection === 'Hebrew Bible' ? lang !== 'Greek' : lang === 'Greek')
          const orig = walked.filter((x) => isOrig(x.row.lang) && normWord(x.row.surface)).sort((a, b) => a.row.sort - b.row.sort)
            .map((x) => ({ ...x, w: normWord(x.row.surface) }))
          for (const x of orig) {
            if (x.s === null) continue
            const words = en.slice(x.s, x.e).toLowerCase().match(/\p{L}+/gu) || []
            if (!enTerms.some((e) => words.some((w) => w.startsWith(e)))) continue
            const k = orig.filter((y) => y.w === x.w && y.row.sort < x.row.sort).length
            let seen = -1
            const i = toks.findIndex((t) => t.locus === locus && t.w === x.w && ++seen === k)
            if (i < 0) { termNotes.push(`${c.n} ${locus}: table word ${x.w} not in the displayed text`); continue }
            // The guard on a table placement: the word's own lemma (macula, looked up as the
            // cross-check does) must be a focus lemma. BSB can fold the term into a neighbour's
            // rendering ("eaten by locusts" on אָכַל, Joel 2:25); that word is not marked.
            const vt = tokens(p.pairs.find((y) => y.locus === locus)?.[c.layer] ?? '')
            const t = toks[i]
            const hit = nth(macula.get(vkey(p, locus)) || [], t.w, occurrence(vt, t))
            if (!hit || !hit.lemmas.some((l) => focusLemmas.has(l))) { termNotes.push(`${c.n} ${locus}: table word ${x.w} ("${en.slice(x.s, x.e)}") is not a focus lemma (${hit ? hit.lemmas.join('+') : 'not in macula'}); not marked`); continue }
            picked.add(i)
          }
        }
      } else if (!origTerms.length && enTerms.length) {
        toks.forEach((t, i) => { if ((focusRe && focusRe.test(t.w)) || forms.has(t.f)) picked.add(i) })
        termNotes.push(`${c.n} English term (${enTerms.join(', ')}) has no alignment on this text; the study focus marked ${picked.size} word(s)`)
      }
    } else {
      toks.forEach((t, i) => { if ((focusRe && focusRe.test(t.w)) || forms.has(t.f)) picked.add(i) })
    }
    const marks = {}
    // A citation whose cited verses carry no marked word at all falls back to whole-verse marks
    // (pinned in the config). In a range where only some verses carry one, the others stay cited
    // rows with no mark: fewer marks, never a guessed one.
    const whole = !picked.size
    let allAligned = true
    let anyShade = false
    for (const locus of c.verses) {
      const mine = [...picked].sort((a, b) => a - b).map((i) => toks[i]).filter((t) => t.locus === locus)
      const vt = tokens(layerText(locus))
      const entry = { original: mine.length ? mine.map((t) => [t.s, t.e]) : whole ? 'verse' : null, english: null }
      // The cross-check: each marked word's lemma, looked up by surface in the verse's macula rows.
      if (mine.length && bibleColl(c.id) && c.layer === 'original') {
        const mrows = macula.get(vkey(p, locus)) || []
        for (const t of mine) {
          const hit = nth(mrows, t.w, occurrence(vt, t))
          if (!hit) lemmaMismatch.push(`${c.n} ${locus} ${t.w} (not in macula)`)
          else if ((how === 'focus' || how === 'terms') && focusLemmas.size && !hit.lemmas.some((l) => focusLemmas.has(l))) lemmaMismatch.push(`${c.n} ${locus} ${t.w} (lemma ${hit.lemmas.join('+')})`)
        }
      }
      // English side: NT and Hebrew Bible by the Berean table. Any other Greek text has no word
      // alignment, so (feedback 2026-12-14, comment 2) its English is marked where the study's
      // English term (focus.english, on normalized words) appears, and only in a row whose original
      // carries a word mark. The mark says how it was made (english_how 'term'); the page gives it
      // its own legend, so a match by word is never shown as an alignment.
      const en = p.pairs.find((x) => x.locus === locus)?.translation
      if (!bibleColl(c.id) && en && Array.isArray(entry.original) && enFocusRe) {
        const hits = tokens(en).filter((t) => enFocusRe.test(t.w)).map((t) => [t.s, t.e])
        if (hits.length) { entry.english = hits; entry.english_how = 'term'; counts.term++ }
        else termNotes.push(`${c.n} ${locus}: no English term (${study.focus.english}) in the English; not marked`)
      }
      if (!bibleColl(c.id) || en == null) { allAligned = false; marks[locus] = entry; continue }
      if (entry.original === null) { marks[locus] = entry; continue }
      const shade = (why) => { entry.english = 'shade'; anyShade = true; allAligned = false; shadeList.push(`${c.n} ${p.work} ${p.chapter}:${num(locus)} (${why})`) }
      if (c.layer === 'lxx') shade('cited layer is the Septuagint; the table is Hebrew')
      else if (entry.original === 'verse') shade('no word marked in the original')
      else {
        const rows = bsb.get(vkey(p, locus))
        const walked = rows ? walkVerse(rows, en) : null
        if (!rows) shade('verse not in the table')
        else if (!walked) shade('the table does not rebuild this verse')
        else {
          const isOrig = (lang) => (p.collection === 'Hebrew Bible' ? lang !== 'Greek' : lang === 'Greek')
          const orig = walked.filter((x) => isOrig(x.row.lang) && normWord(x.row.surface)).sort((a, b) => a.row.sort - b.row.sort)
            .map((x) => ({ ...x, w: normWord(x.row.surface) }))
          const spans = []
          const missing = []
          for (const t of mine) {
            const hit = nth(orig, t.w, occurrence(vt, t))
            if (hit && hit.s !== null) spans.push([hit.s, hit.e])
            else missing.push(`${t.w}${hit ? ' (no English in the table)' : ' (no table row)'}`)
          }
          if (!spans.length) shade(`no table English for ${missing.join(', ')}`)
          else {
            entry.english = [...new Map(spans.map((x) => [x.join(','), x])).values()].sort((a, b) => a[0] - b[0])
            if (missing.length) partial.push(`${c.n} ${p.work} ${p.chapter}:${num(locus)}: unaligned ${missing.join(', ')}`)
          }
        }
      }
      marks[locus] = entry
    }
    c.marks = marks
    // W-10 D6: an English ~ term is a cross-check on the English the table marked from a Greek term.
    const enT = (c.terms || []).filter((t) => !(GREEK.test(t) || HEBREW.test(t))).map((t) => t.toLowerCase())
    if (enT.length && !byTable.has(c.n)) {
      for (const [locus, e] of Object.entries(marks)) {
        if (!Array.isArray(e.english)) continue
        const en = p.pairs.find((x) => x.locus === locus)?.translation ?? ''
        const words = e.english.flatMap(([s0, e0]) => en.slice(s0, e0).toLowerCase().match(/\p{L}+/gu) || [])
        if (!enT.some((t) => words.some((w) => w.startsWith(t)))) termNotes.push(`${c.n} ${locus}: English marks lack the term (${enT.join(', ')})`)
      }
    }
    if (whole) counts.wholeVerse.push(c.n)
    else counts.phrase++
    if (!bibleColl(c.id)) counts.none++
    else if (anyShade) counts.shaded++
    else if (allAligned) counts.aligned++
  }

  const citations = kept.map((c) => ({ n: renum.get(c.n), id: c.id, label: c.label, anchor: c.anchor || null, verses: c.verses, layer: c.layer, kind: c.kind, marks: c.marks, ...(c.window_from ? { window_from: c.window_from } : {}) }))
  const report = edition
    // An edition document carries no frontmatter: its date is the config's (the last corpus commit to the file), and it asks no question.
    ? { title: edition.title, date: study.source.date, question: null, body, citations, figures: edition.figures }
    : { title: field('title') || rep.json.title, date: field('created'), question: field('question'), body, citations }
  writeFileSync(join(outDir, 'report.json'), dump(report))
  writeFileSync(join(outDir, 'passages.json'), dump(passages))
  const stamp = {
    app_report_sha256: sha(raw),
    passage_sha256: Object.fromEntries(Object.entries(passages).map(([k, p]) => [k, sha(JSON.stringify(sortKeys(p)))])),
    exported_at: new Date().toISOString(),
    export_tool_sha: sha(readFileSync(fileURLToPath(import.meta.url))),
  }
  writeFileSync(join(outDir, 'stamp.json'), dump(stamp))

  console.log(`citations: ${citations.length} (links ${citations.filter((c) => c.kind === 'link').length}, plain ${citations.filter((c) => c.kind === 'plain').length})`)
  console.log(`passages: ${Object.keys(passages).length}`)
  for (const w of windows) {
    if (!w.used) fail(`window not used: ${w.id} ${w.locus} (no kept citation of that row)`)
    const rows = passages[w.id].pairs.map((p) => p.locus)
    console.log(`widened window: ${w.id} ${w.locus} from ${w.from} (rows ${rows[0]} to ${rows[rows.length - 1]}, ${rows.length})`)
  }
  for (const c of chapterOnly) console.log(`chapter-only: ${c.label} -> ${c.verses.join(' ')}`)
  for (const c of unresolved) console.log(`unlinked: ${c.label} (${c.unlinked})`)
  console.log(`withheld originals: ${withheldOriginals}`)
  console.log(`no original text in the corpus: ${noOriginal.length}${noOriginal.length ? ` (${noOriginal.join(', ')})` : ''}`)
  console.log(`withheld translations: ${withheldTranslations.length}`)
  for (const w of withheldTranslations) console.log(`withheld translation: ${w}`)
  console.log('layer mismatch: 0')
  console.log('unresolved: 0')
  console.log(`marks original: ${counts.phrase} of ${counts.withText}`)
  if (counts.line) console.log(`marks line (ANE, both columns): ${counts.line}`)
  if (counts.aneEmpty.length) console.log(`marks none (ANE, neither column shown): ${counts.aneEmpty.length}${counts.aneEmpty.length ? ` (${counts.aneEmpty.map((n) => renum.get(n)).join(' ')})` : ''}`)
  console.log(`marks english aligned: ${counts.aligned}`)
  console.log(`marks english shaded: ${counts.shaded}`)
  console.log(`marks english none (non-biblical): ${counts.none}`)
  console.log(`marks english by term (non-biblical rows): ${counts.term}`)
  console.log(`whole-verse original marks: ${counts.wholeVerse.length}${counts.wholeVerse.length ? ` (${counts.wholeVerse.map((n) => renum.get(n)).join(' ')})` : ''}`)
  console.log(`mark lemma mismatches: ${lemmaMismatch.length}`)
  for (const x of lemmaMismatch) console.log(`lemma mismatch: ${x.replace(/^(\d+)/, (n) => renum.get(Number(n)))}`)
  for (const x of shadeList) console.log(`english shaded: ${x.replace(/^(\d+)/, (n) => renum.get(Number(n)))}`)
  for (const x of partial) console.log(`english partial: ${x.replace(/^(\d+)/, (n) => renum.get(Number(n)))}`)
  if (citations.some((c) => kept.find((k) => renum.get(k.n) === c.n)?.terms)) {
    console.log(`focus terms: ${kept.filter((k) => k.terms).length} citations, ${byTable.size} marked through the table from an English term`)
    console.log(`focus term notes: ${termNotes.length}`)
    for (const x of termNotes) console.log(`focus term note: ${x.replace(/^(\d+)/, (n) => renum.get(Number(n)))}`)
  }
  if (study.gate_lemma_mismatches && lemmaMismatch.length) fail(`FAIL mark lemma mismatches: ${lemmaMismatch.length} (gated for this study)`)
  if (withheldOriginals > 0) fail('withheld originals over bound: stop and take the list to Joshua')
  const pinned = [...(study.no_original || [])].sort().join(' ')
  if ([...noOriginal].sort().join(' ') !== pinned) fail(`no original text: ${noOriginal.join(', ') || 'none'}, but the study lists ${pinned || 'none'}`)
  if (withheldTranslations.length > WITHHELD_TRANSLATIONS_CAP) fail('withheld translations over bound: stop and take the list to Joshua')
  return stamp
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href
if (isMain) {
  const argv = process.argv.slice(2)
  const arg = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined }
  const studies = loadStudies()
  const bySlug = (slug) => studies.find((s) => s.slug === slug) || fail(`no study config: ${slug}`)
  const files = ['report.json', 'passages.json']
  if (argv.includes('--measure-bsb')) {
    // One-off measure for the build record: verses the walk rebuilds exactly, against bsb.txt.
    const corpus = need('ORIGO_CORPUS')
    const raw = join(corpus, 'Projects/Ancient Sources Corpus/_raw-sources')
    const table = await loadBsbTable(join(raw, 'bsb_tables.tsv'), null)
    console.log(`table verses: ${table.size}`)
    let n = 0
    let bad = 0
    for (const line of readFileSync(join(raw, 'bsb.txt'), 'utf8').split(/\r?\n/)) {
      const m = /^(.*\S)\s+(\d+):(\d+)\t(.*)$/.exec(line)
      if (!m) continue
      n++
      const rows = table.get(`${bookKey(m[1])} ${Number(m[2])}:${Number(m[3])}`)
      if (!rows || !walkVerse(rows, m[4].trim())) bad++
    }
    console.log(`bsb verses: ${n}; rebuilt exactly: ${n - bad}; not rebuilt (shaded if cited): ${bad}`)
  } else if (argv.includes('--check')) {
    let drift = false
    for (const study of studies) {
      const tmp = mkdtempSync(join(tmpdir(), `study-check-${study.slug}-`))
      try {
        const out = join(GEN, study.slug)
        if (!existsSync(join(out, 'stamp.json'))) { console.log(`export drift: ${study.slug}/missing`); drift = true; continue }
        const fresh = await exportTo(study, tmp)
        const old = JSON.parse(readFileSync(join(out, 'stamp.json'), 'utf8'))
        for (const f of files) {
          if (readFileSync(join(tmp, f), 'utf8') !== readFileSync(join(out, f), 'utf8')) { console.log(`export drift: ${study.slug}/${f}`); drift = true }
        }
        if (fresh.app_report_sha256 !== old.app_report_sha256) { console.log(`export drift: ${study.slug}/app_report_sha256`); drift = true }
      } finally { rmSync(tmp, { recursive: true, force: true }) }
    }
    if (drift) process.exit(1)
    console.log(`export: identical (${studies.length} studies)`)
  } else if (arg('--slug')) {
    const study = bySlug(arg('--slug'))
    const out = join(GEN, study.slug)
    mkdirSync(out, { recursive: true })
    await exportTo(study, out)
    const old = arg('--compare-witness')
    if (old) {
      // W-10 criterion 2: the martureō export equals W-07's apart from the new marks field.
      const strip = (f, s) => f === 'report.json' ? dump({ ...JSON.parse(s), citations: JSON.parse(s).citations.map(({ marks, ...c }) => c) }) : s
      for (const f of files) {
        const same = strip(f, readFileSync(join(out, f), 'utf8')) === strip(f, readFileSync(join(old, f), 'utf8'))
        console.log(`compare-witness: ${f} ${same ? 'equal apart from marks' : 'DIFFERS'}`)
        if (!same) process.exitCode = 1
      }
    }
  } else fail('usage: export-study.mjs --slug <slug> [--compare-witness <dir>] | --check | --measure-bsb')
}
