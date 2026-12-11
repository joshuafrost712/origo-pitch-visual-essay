#!/usr/bin/env node
// W-03 Part A (A4): the deck-to-content converter and its drift check.
//
//   node tools/deck-to-content.mjs [--deck-commit <sha>]            write src/content/pages/<page>.json
//   node tools/deck-to-content.mjs [--deck-commit <sha>] --check    exit 1 on any "content drift: <id>"
//
// The deck is read from the vault at a commit (git show <sha>:<path>), never from the working tree,
// so an uncommitted vault edit cannot leak into a page. With no --deck-commit, the sha is the line
// "approved deck: <sha>" in W/Human Verification/copy-approval.md, and until that line exists, the
// vault's HEAD, with a printed warning (A4; the approval note records no sha today).
//
// Pages: copy-scan's PAGES. Research (W-10) is check-only: for each study in tools/studies/*.json
// (never a glob over W/Copy/outcomes/, which holds files that are not studies) its outcome file's
// blocks are compared with src/content/pages/research-<slug>.json, which W-10 writes.
//
// Block shapes (the deck is Markdown with <!-- id: ... --> markers; copy-scan parses it):
//   "## Heading"                        -> heading
//   "[Label](/href/)"                   -> label, href
//   three lines carrying <u>word</u>    -> text (line 1), note (line 2), label (line 3), mark, markNote
//   "**N. Label.** rest"                -> label, then rest: "The milestone: ..." is text, a final
//                                          "This stage has no price yet." is note, anything before
//                                          the milestone is caption (Home's stage cards)
//   a verbatim: tag ending .heading/.label/.text/.caption -> that field
//   an id ending .label -label -title, or voices.<who>.name -> label
//   text holding one [link](/href/)     -> text (link markup removed), link, href
//   anything else                       -> text
// A tag `state: <s>` becomes a node field `state` (A2: the checks map's state per check), and a tag
// `screen: <n>` a node field `screen` (W-03 Part B, P4.3: Home's two-screen blocks stamp data-screen).
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { PAGES } from './copy-scan.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const MARKER = /<!--\s*id:\s*(\S+)((?:\s+[a-z_]+:\s*\S+)*)\s*-->/g
const FIELDS = ['heading', 'label', 'text', 'caption', 'note', 'href', 'link', 'mark', 'markNote', 'state', 'screen']

function die(msg, code = 2) { console.log(msg); process.exit(code) }

export function parseDeck(raw) {
  const marks = [...raw.matchAll(MARKER)]
  return marks.map((m, i) => {
    const tags = {}
    for (const t of m[2].matchAll(/([a-z_]+):\s*(\S+)/g)) tags[t[1]] = t[2]
    const start = m.index + m[0].length
    const end = i + 1 < marks.length ? marks[i + 1].index : raw.length
    return { id: m[1], tags, body: raw.slice(start, end).trim() }
  })
}

const pending = (b) => b.tags.pending != null || b.tags.place === 'pending'
const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g

export function toNode(b) {
  const n = nodeOf(b)
  if (b.tags.screen) n.screen = b.tags.screen
  return n
}

function nodeOf(b) {
  const n = { id: b.id }
  const body = b.body
  let m
  // A verbatim block keeps the field it was quoted from (a heading quoted as plain text stays a heading).
  const vf = /\.(heading|label|text|caption)$/.exec(b.tags.verbatim || '')
  if (vf && !/^##\s|^\[|\*\*|<u>/.test(body) && !LINK.test(body)) { LINK.lastIndex = 0; n[vf[1] === 'caption' ? 'text' : vf[1]] = body; if (b.tags.state) n.state = b.tags.state; return n }
  LINK.lastIndex = 0
  if ((m = /^##\s+(.+)$/.exec(body)) && !body.includes('\n')) n.heading = m[1].trim()
  else if ((m = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(body))) { n.label = m[1]; n.href = m[2] }
  else if (body.includes('<u>') && body.split('\n').length === 3) {
    const [t, note, label] = body.split('\n').map((s) => s.trim())
    const u = (s) => (/<u>(.*?)<\/u>/.exec(s) || [])[1]
    Object.assign(n, { text: t.replace(/<\/?u>/g, ''), label, note: note.replace(/<\/?u>/g, ''), mark: u(t), markNote: u(note) })
  } else if ((m = /^\*\*(?:\d+\.\s*)?(.+?)\.?\*\*\s*([\s\S]*)$/.exec(body))) {
    n.label = m[1].trim()
    let rest = m[2].trim()
    const at = rest.indexOf('The milestone:')
    if (at > 0) { n.caption = rest.slice(0, at).trim(); rest = rest.slice(at) }
    const tail = /\s*(This stage has no price yet\.)$/.exec(rest)
    if (tail) { n.note = tail[1]; rest = rest.slice(0, tail.index) }
    if (rest) n.text = rest
  } else if (/(\.label|-label|-title)$/.test(b.id) || /^voices\.[\w-]+\.name$/.test(b.id)) n.label = body
  else {
    const links = [...body.matchAll(LINK)]
    if (links.length === 1) { n.text = body.replace(LINK, '$1'); n.link = links[0][1]; n.href = links[0][2] }
    else if (links.length > 1) die(`more than one link in one block: ${b.id}`)
    else n.text = body
  }
  if (b.tags.state) n.state = b.tags.state
  return n
}

// A git hook exports GIT_DIR (absolute in a linked worktree), and `git -C <vault>` then reads the
// site repo instead of the vault. Every vault git call drops the GIT_* variables a hook sets.
const VAULT_ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_(DIR|WORK_TREE|INDEX_FILE|COMMON_DIR|PREFIX|OBJECT_DIRECTORY|ALTERNATE_OBJECT_DIRECTORIES)$/.test(k)))

function vaultRoot(dir) {
  return execFileSync('git', ['-C', dir, 'rev-parse', '--show-toplevel'], { encoding: 'utf8', env: VAULT_ENV }).trim()
}
function show(vault, sha, path) {
  try { return execFileSync('git', ['-C', vault, 'show', `${sha}:${path}`], { encoding: 'utf8', env: VAULT_ENV, maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }) }
  catch { return null }
}

export function resolveSha(W, vault, given) {
  if (given) return given
  const note = join(W, 'Human Verification', 'copy-approval.md')
  const line = existsSync(note) && /^approved deck:\s*([0-9a-f]{7,40})\s*$/m.exec(readFileSync(note, 'utf8'))
  if (line) return line[1]
  console.log('no approved deck sha: checking against HEAD')
  return execFileSync('git', ['-C', vault, 'rev-parse', 'HEAD'], { encoding: 'utf8', env: VAULT_ENV }).trim()
}

const same = (a, b) => FIELDS.every((f) => (a[f] ?? null) === (b[f] ?? null))

async function main() {
  const args = process.argv.slice(2)
  const check = args.includes('--check')
  const i = args.indexOf('--deck-commit')
  const W = process.env.W
  if (!W) die('W not set: source $HOME/.config/origo-site/env')
  const vault = vaultRoot(W)
  const sha = resolveSha(W, vault, i >= 0 ? args[i + 1] : null)
  const rel = (p) => relative(vault, join(W, p))
  console.log(`deck commit: ${sha}`)
  let drift = 0
  const omitted = []
  for (const page of PAGES) {
    const raw = show(vault, sha, rel(`Copy/pages/${page}.md`))
    if (raw == null) die(`missing page at ${sha}: ${page}.md`)
    const blocks = parseDeck(raw)
    for (const b of blocks.filter(pending)) omitted.push(`pending omitted: ${b.id} (${b.tags.pending || 'place: pending'})`)
    const nodes = blocks.filter((b) => !pending(b)).map(toNode)
    const out = join(ROOT, 'src/content/pages', `${page}.json`)
    if (!check) {
      writeFileSync(out, JSON.stringify({ sections: [{ id: `${page}.body`, children: nodes }] }, null, 2) + '\n')
      console.log(`wrote ${page}.json: ${nodes.length} blocks`)
      continue
    }
    const have = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : { sections: [] }
    const got = new Map()
    for (const s of have.sections) for (const n of s.children) got.set(n.id, n)
    for (const n of nodes) if (!got.has(n.id) || !same(n, got.get(n.id))) { console.log(`content drift: ${n.id}`); drift++ }
    for (const id of got.keys()) if (!nodes.some((n) => n.id === id)) { console.log(`content drift: ${id} (not in the deck)`); drift++ }
    const order = [...got.keys()].filter((id) => nodes.some((n) => n.id === id))
    if (order.join() !== nodes.map((n) => n.id).filter((id) => got.has(id)).join()) { console.log(`content drift: ${page} (block order)`); drift++ }
  }
  // W-10 studies: check only.
  const studies = readdirSync(join(ROOT, 'tools/studies')).filter((f) => f.endsWith('.json')).sort()
  for (const f of studies) {
    const slug = JSON.parse(readFileSync(join(ROOT, 'tools/studies', f), 'utf8')).slug
    const raw = show(vault, sha, rel(`Copy/outcomes/${slug}.md`))
    if (raw == null) { console.log(`content drift: research-${slug} (no outcome file at ${sha})`); drift++; continue }
    const jf = join(ROOT, 'src/content/pages', `research-${slug}.json`)
    if (!existsSync(jf)) { console.log(`content drift: research-${slug} (no content file)`); drift++; continue }
    const got = new Map()
    for (const s of JSON.parse(readFileSync(jf, 'utf8')).sections) for (const n of s.children) got.set(n.id, n)
    for (const b of parseDeck(raw).filter((b) => !pending(b))) {
      const g = got.get(b.id)
      const n = toNode(b)
      const val = (x) => x && (x.text ?? x.label ?? x.heading ?? x.caption)
      if (!g || (val(n) !== val(g) && !FIELDS.every((k) => n[k] == null || n[k] === g[k]))) { console.log(`content drift: ${b.id}`); drift++ }
    }
    console.log(`checked research-${slug}`)
  }
  for (const l of omitted) console.log(l)
  if (check) { console.log(drift ? `drift: ${drift}` : 'drift: 0'); process.exit(drift ? 1 : 0) }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main()
