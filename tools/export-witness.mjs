#!/usr/bin/env node
// Origo site W-07 D2: the witness-page export. The only reader of the Origo app; the build never
// calls it. Run on Joshua's machine with the app up:
//
//   node tools/export-witness.mjs            writes src/content/generated/witness/{report,passages,stamp}.json
//   node tools/export-witness.mjs --check    re-exports into a temp folder and compares (export: identical)
//
// It reads GET /api/research/report/martyreo and one POST /api/view per distinct cited id, from
// http://127.0.0.1:8077 only. Private inputs come from the environment and the script refuses to
// run without them (W-00 public-repo rule): ORIGO_CORPUS (licence tiers and the retrieval index,
// read only), ORIGO_COPY_RULES (the blocklist), ORIGO_WITNESS_REWRITES (the lexicon rewrites; this
// file holds no term). The app's payload is untrusted data: only allowlisted fields are written.
import { createHash } from 'node:crypto'
import { createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { compile, norm } from './copy-scan.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = join(HERE, '..')
const OUT = join(ROOT, 'src/content/generated/witness')
const SLUG = 'martyreo'
const APP = 'http://127.0.0.1:8077'
const CONTEXT = 3
const CHAPTER_ONLY_CAP = 7
const UNLINKED_CAP = 5
const WITHHELD_TRANSLATIONS_CAP = 3
const MARTYR_RE = /μαρτυ/
const MARTYR = { test: (s) => MARTYR_RE.test(String(s).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()) }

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
const PLAIN = new RegExp(String.raw`(?<![\p{L}\d])(${BOOK_RE})\.?\s((?:${REF}|\d+(?![:\d]))(?:[;,]\s?${REF})*)(\s?LXX)?`
  + String.raw`|(?<![\p{L}\d:.§,–-])(${REF}(?:[;,]\s?${REF})*)(\s?LXX)?`, 'gu')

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
  const rows = JSON.parse(readFileSync(join(HERE, 'witness-licences.json'), 'utf8')).rows
  return new Map(rows.map((r) => [r.edition, r]))
}

/**
 * One function decides the licence of one layer of one passage: {status:'open', line, source} or
 * {status:'withheld', reason}. Inputs in order: the index licence; the frontmatter licence and
 * translation_source; the frontmatter sources_used / editions, each looked up in
 * tools/witness-licences.json. Unresolved is withheld, never guessed.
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

// ---------- the export ----------

const sha = (s) => createHash('sha256').update(s).digest('hex')
const sortKeys = (x) => Array.isArray(x) ? x.map(sortKeys)
  : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, sortKeys(x[k])])) : x
const dump = (x) => `${JSON.stringify(sortKeys(x), null, 2)}\n`

async function exportTo(outDir) {
  const corpus = need('ORIGO_CORPUS')
  const rules = JSON.parse(readFileSync(need('ORIGO_COPY_RULES'), 'utf8'))
  const rewrites = JSON.parse(readFileSync(need('ORIGO_WITNESS_REWRITES'), 'utf8'))
  const tiers = JSON.parse(readFileSync(join(corpus, 'Projects/Ancient Sources Corpus/MANIFEST/licence-tiers.json'), 'utf8'))
  const table = loadLicenceTable()
  const unlinked = JSON.parse(readFileSync(join(HERE, 'witness-unlinked.json'), 'utf8')).rows
  if (unlinked.length > UNLINKED_CAP) fail('unlinked over cap')

  const rep = await getJson(`/api/research/report/${SLUG}`)
  if (!rep.json || rep.json.slug !== SLUG) fail('app report missing or not martyreo')
  const raw = String(rep.json.markdown || '')
  const fmEnd = raw.startsWith('---\n') ? raw.indexOf('\n---\n', 4) : -1
  const fmText = fmEnd > 0 ? raw.slice(4, fmEnd) : ''
  const field = (k) => { const m = new RegExp(`^${k}:\\s*(.*)$`, 'm').exec(fmText); return m ? m[1].trim().replace(/^['"]|['"]$/g, '') : null }
  let body = fmEnd > 0 ? raw.slice(fmEnd + 5) : raw
  const cut = body.search(/^## References\s*$/m)
  if (cut < 0) fail('no References heading to cut at')
  body = body.slice(0, cut).trimEnd() + '\n'
  console.log('references: omitted')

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
    const [idAnchor, label = '', focus = ''] = m[1].split('|')
    const [id, anchor = ''] = idAnchor.split('#')
    const n = cites.length + 1
    cites.push({ n, kind: 'link', id, anchor, label, focus })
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
      if (isHeb) c.layer = 'lxx'
      const text = (p) => c.layer === 'lxx' ? (p.extra || []).find((e) => e.lang === 'lxx')?.text || '' : p.original?.text || ''
      verses = v.pairs.filter((p) => MARTYR.test(text(p))).map((p) => String(p.locus)).slice(0, CHAPTER_ONLY_CAP)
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
      if (miss.length) { if (process.env.WITNESS_DEBUG) console.log(c.label, c.verses, miss); fail(`layer mismatch: ${c.n}`) }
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
  const passages = {}
  let withheldOriginals = 0
  const withheldTranslations = []
  for (const id of [...new Set(kept.map((c) => c.id))]) {
    const v = views.get(id)
    const fm = v.frontmatter || {}
    const coll = id.split('.')[0]
    const meta = { indexLicence: idx.get(id) ?? null, frontmatter: fm }
    const base = { id, collection: String(fm.collection || coll), work: String(fm.work || ''), chapter: fm.chapter ?? null }
    if (coll === 'secondary-literature') {
      passages[id] = { ...base, author: String(fm.author || ''), year: fm.year ?? null, metadata_only: true, pairs: [], licences: {}, edition: null }
      continue
    }
    const want = new Set()
    for (const c of kept.filter((k) => k.id === id)) {
      for (const x of c.verses) {
        const i = v.pairs.findIndex((p) => String(p.locus) === x)
        for (let j = Math.max(0, i - CONTEXT); j <= Math.min(v.pairs.length - 1, i + CONTEXT); j++) want.add(j)
      }
    }
    const licences = { original: licenceFor('original', meta, tiers, table), translation: licenceFor('translation', meta, tiers, table) }
    const hasLxx = v.pairs.some((p) => (p.extra || []).some((e) => e.lang === 'lxx'))
    if (hasLxx) licences.lxx = licenceFor('lxx', meta, tiers, table)
    if (licences.original.status !== 'open') { withheldOriginals++; console.log(`withheld original: ${id} (${licences.original.reason})`) }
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

  const citations = kept.map((c) => ({ n: renum.get(c.n), id: c.id, label: c.label, anchor: c.anchor || null, verses: c.verses, layer: c.layer, kind: c.kind }))
  const report = { title: field('title') || rep.json.title, date: field('created'), question: field('question'), body, citations }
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
  for (const c of chapterOnly) console.log(`chapter-only: ${c.label} -> ${c.verses.join(' ')}`)
  for (const c of unresolved) console.log(`unlinked: ${c.label} (${c.unlinked})`)
  console.log(`withheld originals: ${withheldOriginals}`)
  console.log(`withheld translations: ${withheldTranslations.length}`)
  for (const w of withheldTranslations) console.log(`withheld translation: ${w}`)
  console.log('layer mismatch: 0')
  console.log('unresolved: 0')
  if (withheldOriginals > 0) fail('withheld originals over bound: stop and take the list to Joshua')
  if (withheldTranslations.length > WITHHELD_TRANSLATIONS_CAP) fail('withheld translations over bound: stop and take the list to Joshua')
  return stamp
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href
if (isMain) {
  if (process.argv.includes('--check')) {
    const tmp = mkdtempSync(join(tmpdir(), 'witness-check-'))
    try {
      const fresh = await exportTo(tmp)
      const old = JSON.parse(readFileSync(join(OUT, 'stamp.json'), 'utf8'))
      let drift = false
      for (const f of ['report.json', 'passages.json']) {
        if (readFileSync(join(tmp, f), 'utf8') !== readFileSync(join(OUT, f), 'utf8')) { console.log(`export drift: ${f}`); drift = true }
      }
      if (fresh.app_report_sha256 !== old.app_report_sha256) { console.log('export drift: app_report_sha256'); drift = true }
      if (drift) process.exit(1)
      console.log('export: identical')
    } finally { rmSync(tmp, { recursive: true, force: true }) }
  } else {
    mkdirSync(OUT, { recursive: true })
    await exportTo(OUT)
  }
}
