#!/usr/bin/env node
// W-01 D3: the copy scan. Generic: it holds no rule text. The rules live outside this public
// repo, in the file named by ORIGO_COPY_RULES, and the scan refuses to run without them.
//
//   node tools/copy-scan.mjs --deck <pages-dir> --figures <figures.md>
//   node tools/copy-scan.mjs --dist <dir> [--require]
//   node tools/copy-scan.mjs --diff <git-range>
//   node tools/copy-scan.mjs --text <file>...
//   node tools/copy-scan.mjs --extra <file>        (W-07: one deck-format file outside the pages in PAGES)
//
// Exit 0 clean, 1 on any hit, 2 when it cannot run (no rules, bad arguments, no ORIGO_REPO for
// a verbatim source). Hit lines name the block, the list and the rule number, never the term,
// so the output of a private list can be pasted anywhere.
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { join, basename, relative, sep } from 'node:path'
import { execFileSync } from 'node:child_process'

// 'about' left on 2026-12-10 (feedback round P2, decision D2): the About page folded into Story, and
// /about/ redirects to /story/ in both deploy/htaccess-*.template files.
export const PAGES = ['site', 'home', 'story', 'how-it-works', 'church', 'roadmap', 'voices', 'under-the-hood', 'contact']
const COPY_PATHS = ['src/content/', 'src/pages/', 'public/', 'src/App.tsx', 'src/tabs/', 'src/components/']
const RULES_FIXTURE = 'tests/fixtures/copy-rules.fixture.json'
// W-03 Part A (A3, decision W-03/1 answered 2026-12-11): one word cap per page in PAGES, over every
// non-pending block, figure labels included and *.fig.alt blocks (screen-reader text) excluded. A page
// in PAGES with no cap is a hit, so a new page cannot slip past the caps.
export const LIMITS = {
  // home raised provisionally from 800 to 820 (Joshua, 2026-12-15: the copy draft's Home counts 818 with
  // figure alt text; preview review). church raised from 1300 to 1400 the same day, when two figures moved back to it.
  hero: 10, home: 820, screens: 300,
  // story and how-it-works raised provisionally (Joshua, 2026-12-14: keep feedback batch
  // 2026-12-14's new copy for now; he will say what to keep or cut). Were 1300 and 1000.
  // story 1700, set by Joshua 2026-12-15 ("Keep Story cap 1,700"): his own story.json edits (batch
  // 2026-12-15T17-26) and the bracelet caption bring it to 1,684; no trim.
  // story 1720, Joshua 2026-12-17 ("Raise cap to 1,720"): his timeline years and new sentences, after
  // his audit cuts, bring it to 1,711.
  // church: provisional, Joshua 2026-12-15, open choice 9 in feedback/copy-draft-2026-12-15.md (the draft runs 1,276 words).
  // church 1410 and roadmap 830, Joshua 2026-12-17 (plan 2026-12-17): his need opening and the commentary
  // chart (church 1,405 with three blocks parked); "Three roadmaps, one story" moved from how-it-works,
  // trimmed by 39 words (roadmap 827).
  // church 1420, Joshua 2026-12-17 (plan 2026-12-17, A2 counts): the commentary chart's title, labels and
  // source credit bring church to 1,417.
  // story 1725, Joshua 2026-12-18 ("Raise cap to 1,725", plan 2026-12-18): the About card's role line and
  // the visible rail label "The story" bring it to 1,724.
  pages: { site: 60, home: 820, story: 1725, 'how-it-works': 1100, church: 1420, roadmap: 830, voices: 350, 'under-the-hood': 1000, contact: 450 },
}

function die(msg) { console.log(msg); process.exit(2) }

// ---------- normalisation and matching ----------

// Fold diacritics (NFD, strip marks), dash variants to '-', curly apostrophes to "'", and every
// whitespace run (no-break spaces included) to one space. Case is folded by the regex flag, so
// a case_sensitive entry can still see capitals.
export function norm(s) {
  return String(s)
    .normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[‐‑‒–—―−]/g, '-')
    .replace(/[‘’ʼ]/g, "'")
    .replace(/[\s   ⁠]+/gu, ' ')
}
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export function compile(entry) {
  const src = entry.term != null ? esc(norm(entry.term)) : norm(entry.pattern)
  const flags = 'gu' + (entry.case_sensitive ? '' : 'i')
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${src})(?![\\p{L}\\p{N}])`, flags)
}

function prep(list = []) {
  return list.map((e, i) => ({ ...e, n: i, re: e.term != null || e.pattern != null ? compile(e) : null }))
}

function matches(text, rule) {
  if (!rule.re) return []
  rule.re.lastIndex = 0
  const out = []
  const t = norm(text)
  // allow_text: exact sentences in which this rule's term is allowed (Joshua, 2026-12-17: one guarded site
  // may be named in the church commentary chart's credit, church.need.fig.credit, and nowhere else).
  // A hit is excused only when it lies wholly inside one of those sentences, in every scan mode.
  const spans = []
  for (const a of rule.allow_text || []) {
    const s = norm(a)
    for (let i = t.indexOf(s); s && i !== -1; i = t.indexOf(s, i + 1)) spans.push([i, i + s.length])
  }
  let m
  while ((m = rule.re.exec(t))) {
    const hit = { index: m.index, end: m.index + m[0].length }
    if (!spans.some(([a, b]) => hit.index >= a && hit.end <= b)) out.push(hit)
    if (m[0] === '') rule.re.lastIndex++
  }
  return out
}

function loadRules() {
  const p = process.env.ORIGO_COPY_RULES
  if (!p || !existsSync(p)) die('rules file not found')
  let r
  try { r = JSON.parse(readFileSync(p, 'utf8')) } catch (e) { die(`rules file unreadable: ${e.message}`) }
  const blockAll = prep(r.blocklist)
  return {
    policy: r.provisional_policy === 'ban' ? 'ban' : 'tag',
    block: blockAll.filter((e) => !e.allowed && !e.human_check && e.re),
    humanChecks: blockAll.filter((e) => e.human_check),
    retired: prep(r.retired),
    provisional: prep(r.provisional),
    home: prep(r.home_terms),
    verbatimRequired: r.verbatim_required || [],
    require: (r.require || []).map((e) => e.id),
  }
}

// ---------- the deck ----------

const MARKER = /<!--\s*id:\s*(\S+)((?:\s+[a-z_]+:\s*\S+)*)\s*-->/g

export function parsePage(file) {
  const raw = readFileSync(file, 'utf8')
  const page = basename(file, '.md')
  const blocks = []
  const marks = [...raw.matchAll(MARKER)]
  marks.forEach((m, i) => {
    const tags = {}
    for (const t of m[2].matchAll(/([a-z_]+):\s*(\S+)/g)) tags[t[1]] = t[2]
    const start = m.index + m[0].length
    const end = i + 1 < marks.length ? marks[i + 1].index : raw.length
    blocks.push({ id: m[1], tags, body: raw.slice(start, end).trim(), page, file, line: raw.slice(0, m.index).split('\n').length })
  })
  const preamble = marks.length ? raw.slice(0, marks[0].index) : raw
  return { page, file, blocks, preamble }
}

// The prose a reader sees: links keep their text, markdown punctuation goes.
export function plain(body) {
  return body
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/[*_`]+/g, '')
}
export const words = (s) => (plain(s).match(/[\p{L}\p{N}][\p{L}\p{N}'’.,$%-]*/gu) || []).length
const isPending = (b) => b.tags.pending != null || b.tags.place === 'pending'
const ws = (s) => String(s).replace(/\s+/g, ' ').trim()

function findNode(x, id) {
  if (Array.isArray(x)) { for (const v of x) { const f = findNode(v, id); if (f) return f } return null }
  if (x && typeof x === 'object') {
    if (x.id === id) return x
    for (const v of Object.values(x)) { const f = findNode(v, id); if (f) return f }
  }
  return null
}

const sourceCache = new Map()
function resolveVerbatim(ref) {
  const m = /^([\w.-]+?\.json)(?:@([0-9a-f]{7,40}))?#([^#]+)\.([a-zA-Z]+)$/.exec(ref)
  if (!m) return { error: 'bad verbatim reference' }
  const [, file, sha, nodeId, field] = m
  const repo = process.env.ORIGO_REPO
  if (!repo) die('ORIGO_REPO not set: needed to read verbatim sources')
  const key = `${file}@${sha || 'worktree'}`
  if (!sourceCache.has(key)) {
    let text = null
    try {
      text = sha
        ? execFileSync('git', ['-C', repo, 'show', `${sha}:src/content/${file}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 })
        : readFileSync(join(repo, 'src/content', file), 'utf8')
    } catch { text = null }
    sourceCache.set(key, text == null ? null : JSON.parse(text))
  }
  const doc = sourceCache.get(key)
  if (!doc) return { error: 'verbatim source not found' }
  const node = findNode(doc, nodeId)
  if (!node || node[field] == null) return { error: 'verbatim source not found' }
  const v = node[field]
  return { text: Array.isArray(v) ? v.join('\n\n') : String(v) }
}

function figureIds(file) {
  if (!file || !existsSync(file)) die(`figures file not found: ${file}`)
  const ids = new Set()
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const m = /^\|\s*([a-z0-9][a-z0-9-]*)\s*\|/.exec(line)
    if (m && m[1] !== 'id') ids.add(m[1])
  }
  return ids
}

function deckMode(dir, figuresFile) {
  const R = loadRules()
  if (!dir || !existsSync(dir)) die(`pages folder not found: ${dir}`)
  const figs = figureIds(figuresFile)
  const hits = []
  const info = []
  const hit = (label, detail) => hits.push(`${label}: ${detail}`)

  const files = readdirSync(dir).filter((f) => f.endsWith('.md')).sort()
  for (const p of PAGES) if (!files.includes(`${p}.md`)) hit('missing page', `${p}.md`)
  const pages = files.map((f) => parsePage(join(dir, f)))
  const all = []
  const seen = new Set()
  for (const pg of pages) {
    if (!pg.blocks.length) hit('no blocks', basename(pg.file))
    // Text outside any block is still checked against the private and retired lists.
    for (const r of R.block) if (matches(pg.preamble, r).length) hit('blocklist hit', `${basename(pg.file)} preamble (rule ${r.n})`)
    for (const r of R.retired) if (matches(pg.preamble, r).length) hit('retired line', `${basename(pg.file)} preamble (${r.family || 'rule ' + r.n})`)
    for (const b of pg.blocks) {
      all.push(b)
      if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(b.id) || !b.id.startsWith(pg.page + '.')) hit('bad id', b.id)
      if (seen.has(b.id)) hit('duplicate id', b.id)
      seen.add(b.id)
      const text = plain(b.body)
      const homeLike = b.id.startsWith('home.') || b.id.startsWith('site.')
      // The private list also reads link targets and markup, which plain() strips.
      for (const r of R.block) if (matches(`${text}\n${b.body}`, r).length) hit('blocklist hit', `${b.id} (rule ${r.n})`)
      for (const r of R.retired) if (matches(text, r).length) hit('retired line', `${b.id} (${r.family || 'rule ' + r.n})`)
      if (homeLike) for (const r of R.home) if (matches(text, r).length) hit('insider term on home', `${b.id} (rule ${r.n})`)
      if (R.provisional.some((r) => matches(text, r).length)) {
        const tagged = b.tags.provisional === 'rarity'
        if (homeLike) hit('rarity figure on home', b.id)
        else if (!tagged) hit('unflagged rarity figure', b.id)
        else if (R.policy === 'ban') hit('rarity figure banned (W-01/7)', b.id)
      }
      if (b.tags.fig && !figs.has(b.tags.fig)) hit('unknown figure', `${b.tags.fig} in ${b.id}`)
      if (b.tags.verbatim) {
        const v = resolveVerbatim(b.tags.verbatim)
        if (v.error) hit(v.error, b.id)
        else if (ws(v.text) !== ws(b.body)) hit('verbatim mismatch', b.id)
      }
    }
  }
  for (const req of R.verbatimRequired) {
    const ok = all.some((b) => b.tags.verbatim === req.ref && (!req.page || b.page === req.page))
    if (!ok) {
      const node = (/#([^#]+)\.[a-zA-Z]+$/.exec(req.ref) || [])[1] || req.ref
      hit('missing verbatim', `${node}${req.page ? ` (${req.page})` : ''}`)
    }
  }
  for (const id of R.require) if (!seen.has(id)) hit('missing block', id)

  // Home: the hero headline, the two-screen rule and the page budget.
  const home = pages.find((p) => p.page === 'home')
  if (home) {
    const hero = home.blocks.find((b) => b.id === 'home.hero.headline')
    if (!hero) hit('missing block', 'home.hero.headline')
    else {
      const n = words(hero.body)
      info.push(`hero headline: ${n} words`)
      if (n > LIMITS.hero) hit('hero headline too long', `${n} words`)
    }
    const live = home.blocks.filter((b) => !isPending(b))
    const homeWords = live.reduce((s, b) => s + words(b.body), 0)
    info.push(`home words: ${homeWords}`)
    if (homeWords > LIMITS.home) hit('home too long', `${homeWords} words`)
    const screenWords = live.filter((b) => b.tags.screen).reduce((s, b) => s + words(b.body), 0)
    info.push(`screens 1-2 words: ${screenWords}`)
    if (screenWords > LIMITS.screens) hit('two screens too long', `${screenWords} words`)
    for (const s of ['1', '2']) if (!home.blocks.some((b) => b.tags.screen === s)) hit('missing screen block', s)
    let leftScreens = false
    let last = 0
    for (const b of home.blocks) {
      if (!b.tags.screen) { leftScreens = true; continue }
      const s = Number(b.tags.screen)
      if (leftScreens || !(s === 1 || s === 2) || s < last) hit('screen block out of order', b.id)
      last = Math.max(last, s)
    }
  } else hit('missing block', 'home.hero.headline')

  // Per-page caps (A3).
  for (const p of PAGES) {
    const pg = pages.find((x) => x.page === p)
    if (!pg) continue
    const cap = LIMITS.pages[p]
    const n = pg.blocks.filter((b) => !isPending(b) && !/\.fig\.alt$/.test(b.id)).reduce((s, b) => s + words(b.body), 0)
    info.push(`page words: ${p} ${n} of ${cap ?? 'no cap'}`)
    if (cap == null) hit('no cap', p)
    else if (n > cap) hit('page too long', `${p} ${n} words`)
  }

  const pending = all.filter(isPending)
  console.log(`blocks: ${all.length}`)
  for (const l of info) console.log(l)
  console.log(`pending blocks: ${pending.length}`)
  for (const b of pending) console.log(`pending: ${b.id} (${b.tags.pending || 'place: pending'})`)
  if (R.humanChecks.length) {
    console.log(`human checks: ${R.humanChecks.length}`)
    for (const r of R.humanChecks) console.log(`human check: ${r.rule}`)
  }
  for (const h of hits) console.log(h)
  console.log(hits.length ? `hits: ${hits.length}` : 'hits: 0')
  process.exit(hits.length ? 1 : 0)
}

// ---------- built pages ----------

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'])
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) =>
  e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : (ENT[e.toLowerCase()] ?? m))
const attr = (a, name) => { const m = new RegExp(`(?:^|\\s)${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(a); return m ? decode(m[2] ?? m[3] ?? m[4]) : null }

// Visible text as segments, each marked whether it sits inside data-provisional="rarity".
export function htmlText(html) {
  const src = html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|template)\b[\s\S]*?<\/\1\s*>/gi, ' ')
  const segs = []
  const nodes = []
  const stack = []
  const re = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)([^>]*)>|([^<]+)/g
  let m
  const prov = () => stack.some((s) => s.prov)
  while ((m = re.exec(src))) {
    if (m[4] != null) { const t = decode(m[4]); if (t.trim()) segs.push({ text: t, prov: prov() }); continue }
    const [, close, tagRaw, a] = m
    const tag = tagRaw.toLowerCase()
    if (close) { const i = stack.map((s) => s.tag).lastIndexOf(tag); if (i >= 0) stack.length = i; continue }
    const node = attr(a, 'data-dfb-node')
    if (node) nodes.push(node)
    for (const name of ['alt', 'aria-label', 'title']) { const v = attr(a, name); if (v && v.trim()) segs.push({ text: v, prov: prov() || attr(a, 'data-provisional') === 'rarity' }) }
    if (!VOID.has(tag) && !/\/\s*$/.test(a)) stack.push({ tag, prov: attr(a, 'data-provisional') === 'rarity' })
  }
  return { segs, nodes }
}

function walkHtml(dir) {
  const out = []
  for (const f of readdirSync(dir)) {
    const p = join(dir, f)
    const rel = relative(dir, p)
    if (statSync(p).isDirectory()) { if (f !== 'legacy') for (const q of walkHtml(p)) out.push(join(f, q)) }
    else if (f.endsWith('.html')) out.push(rel)
  }
  return out
}

function distMode(dir, requireIds) {
  const R = loadRules()
  if (!dir || !existsSync(dir)) die(`dist folder not found: ${dir}`)
  const hits = []
  const files = walkHtml(dir).sort()
  for (const f of files) {
    const { segs, nodes } = htmlText(readFileSync(join(dir, f), 'utf8'))
    const rel = f.split(sep).join('/')
    const isHome = rel === 'index.html'
    for (const s of segs) {
      for (const r of R.block) if (matches(s.text, r).length) hits.push(`blocklist hit: ${rel} (rule ${r.n})`)
      for (const r of R.retired) if (matches(s.text, r).length) hits.push(`retired line: ${rel} (${r.family || 'rule ' + r.n})`)
      if (isHome) for (const r of R.home) if (matches(s.text, r).length) hits.push(`insider term on home: ${rel} (rule ${r.n})`)
      if (R.provisional.some((r) => matches(s.text, r).length)) {
        if (isHome) hits.push(`rarity figure on home: ${rel}`)
        else if (!s.prov) hits.push(`unflagged rarity figure: ${rel}`)
        else if (R.policy === 'ban') hits.push(`rarity figure banned (W-01/7): ${rel}`)
      }
    }
    if (requireIds) for (const id of R.require) if (!nodes.includes(id)) hits.push(`missing required: ${id} in ${rel}`)
  }
  console.log(`pages: ${files.length}`)
  const uniq = [...new Set(hits)]
  for (const h of uniq) console.log(h)
  console.log(`hits: ${uniq.length}`)
  process.exit(uniq.length ? 1 : 0)
}

// ---------- the leak check over a pushed range ----------

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 512 << 20 })

function diffMode(range) {
  const R = loadRules()
  if (!range) die('usage: --diff <git-range>')
  for (const r of R.block) for (const p of r.allow_paths || []) {
    if (COPY_PATHS.some((c) => c.startsWith(p) || p.startsWith(c))) die(`allow_paths covers copy: rule ${r.n}`)
  }
  const allowed = (r, path) => (r.allow_paths || []).some((p) => path.startsWith(p))
  const hits = []
  const end = range.includes('..') ? range.split(/\.\.\.?/)[1] || 'HEAD' : range
  try { git('rev-parse', '--verify', '--quiet', `${end}^{commit}`) } catch { die(`bad range: ${range}`) }

  // Added lines, commit by commit, so a term added and later removed is still caught.
  const log = git('log', '-p', '-U0', '--no-color', '--no-ext-diff', '--format=%x00COMMIT %H', range)
  let path = null
  let ln = 0
  for (const line of log.split('\n')) {
    if (line.startsWith('\0COMMIT ')) { path = null; continue }
    if (line.startsWith('+++ ')) { path = line.startsWith('+++ b/') ? line.slice(6) : null; continue }
    const h = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line)
    if (h) { ln = Number(h[1]); continue }
    if (path && line.startsWith('+')) {
      const text = line.slice(1)
      for (const r of R.block) if (!allowed(r, path) && matches(text, r).length) hits.push(`rule term in pushed diff: blocklist in ${path}:${ln}`)
      ln++
    }
  }
  // Commit messages.
  for (const rec of git('log', '--format=%H%x1f%B%x1e', range).split('\x1e')) {
    const [sha, msg] = rec.trim().split('\x1f')
    if (!sha) continue
    for (const r of R.block) if (matches(msg || '', r).length) hits.push(`rule term in pushed diff: blocklist in commit ${sha.slice(0, 12)} message`)
  }
  // Added and renamed paths.
  const paths = new Set(git('log', '--format=', '--name-only', '--diff-filter=AR', range).split('\n').filter(Boolean))
  for (const p of paths) for (const r of R.block) if (!allowed(r, p) && matches(p, r).length) hits.push(`rule term in pushed diff: blocklist in path ${p}`)
  // A tracked rules file, other than the invented fixture.
  for (const p of git('ls-tree', '-r', '--name-only', end).split('\n')) {
    if (/(^|\/)copy-rules[^/]*\.json$/.test(p) && p !== RULES_FIXTURE) hits.push(`rule file tracked: ${p}`)
  }
  const uniq = [...new Set(hits)]
  console.log(`range: ${range}`)
  for (const h of uniq) console.log(h)
  console.log(`hits: ${uniq.length}`)
  process.exit(uniq.length ? 1 : 0)
}

// ---------- raw text (criterion 11) ----------

function textMode(files) {
  const R = loadRules()
  if (!files.length) die('usage: --text <file>...')
  const fams = [...new Set(R.retired.map((r) => r.family || `rule ${r.n}`))]
  const count = Object.fromEntries(fams.map((f) => [f, 0]))
  const lines = []
  for (const f of files) {
    if (!existsSync(f)) die(`file not found: ${f}`)
    readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      for (const r of R.retired) {
        const n = matches(line, r).length
        if (n) { const fam = r.family || `rule ${r.n}`; count[fam] += n; lines.push(`${f}:${i + 1} ${fam}`) }
      }
    })
  }
  console.log(`retired hits: ${Object.values(count).reduce((a, b) => a + b, 0)}`)
  for (const f of fams) console.log(`family ${f}: ${count[f]}`)
  for (const l of lines) console.log(l)
  process.exit(0)
}

// ---------- one extra deck file (W-07) ----------

// The blocklist, retired and provisional rules over one deck-format file (for example
// W/Copy/outcomes/witness.md), without the nine-page completeness, Home or verbatim rules.
function extraMode(file) {
  const R = loadRules()
  if (!file || !existsSync(file)) die(`file not found: ${file}`)
  const pg = parsePage(file)
  const hits = []
  const hit = (label, detail) => hits.push(`${label}: ${detail}`)
  if (!pg.blocks.length) hit('no blocks', basename(file))
  for (const r of R.block) if (matches(pg.preamble, r).length) hit('blocklist hit', `${basename(file)} preamble (rule ${r.n})`)
  for (const r of R.retired) if (matches(pg.preamble, r).length) hit('retired line', `${basename(file)} preamble (${r.family || 'rule ' + r.n})`)
  const seen = new Set()
  for (const b of pg.blocks) {
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(b.id) || !b.id.startsWith(pg.page + '.')) hit('bad id', b.id)
    if (seen.has(b.id)) hit('duplicate id', b.id)
    seen.add(b.id)
    const text = plain(b.body)
    for (const r of R.block) if (matches(`${text}\n${b.body}`, r).length) hit('blocklist hit', `${b.id} (rule ${r.n})`)
    for (const r of R.retired) if (matches(text, r).length) hit('retired line', `${b.id} (${r.family || 'rule ' + r.n})`)
    if (R.provisional.some((r) => matches(text, r).length)) {
      if (b.tags.provisional !== 'rarity') hit('unflagged rarity figure', b.id)
      else if (R.policy === 'ban') hit('rarity figure banned (W-01/7)', b.id)
    }
  }
  console.log(`blocks: ${pg.blocks.length}`)
  console.log(`words: ${pg.blocks.reduce((s, b) => s + words(b.body), 0)}`)
  for (const h of hits) console.log(h)
  console.log(`hits: ${hits.length}`)
  process.exit(hits.length ? 1 : 0)
}

// ---------- main ----------

const isMain = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href
if (isMain) {
  const a = process.argv.slice(2)
  const get = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined }
  if (a.includes('--deck')) deckMode(get('--deck'), get('--figures'))
  else if (a.includes('--dist')) distMode(get('--dist'), a.includes('--require'))
  else if (a.includes('--diff')) diffMode(get('--diff'))
  else if (a.includes('--extra')) extraMode(get('--extra'))
  else if (a.includes('--text')) textMode(a.slice(a.indexOf('--text') + 1).filter((x) => !x.startsWith('--')))
  else die('usage: copy-scan.mjs --deck <dir> --figures <file> | --dist <dir> [--require] | --diff <range> | --text <file>... | --extra <file>')
}
