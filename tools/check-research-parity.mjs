#!/usr/bin/env node
// Feedback plan 2026-12-15b (Copy changes, second route): src/content/pages/research.json is outside
// the deck pipeline (no generator writes it, deck-to-content does not read it). It is edited by hand
// from the vault file W/Copy/outcomes/research.md. This check keeps the two in step:
//   - every non-pending block in research.md has a node in research.json with the same words;
//   - every node in research.json has a block in research.md (nothing hand-added outside the deck);
//   - the order of ids is the same.
//
//   node tools/check-research-parity.mjs                  read research.md at the vault's HEAD
//   node tools/check-research-parity.mjs --deck <file>    read a file instead (tests, mutations)
//   node tools/check-research-parity.mjs --json <file>    compare another JSON file
// Exit 1 on any "research parity: ..." line. Runs in pre-push hook 55-research.sh.
import { readFileSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { parseDeck, toNode } from './deck-to-content.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null }
const VAULT_ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/.test(k)))

function deckText() {
  const f = arg('--deck')
  if (f) return readFileSync(f, 'utf8')
  const W = process.env.W
  if (!W) { console.log('research parity: W is not set (source ~/.config/origo-site/env)'); process.exit(2) }
  const vault = execFileSync('git', ['-C', W, 'rev-parse', '--show-toplevel'], { encoding: 'utf8', env: VAULT_ENV }).trim()
  const rel = relative(vault, join(W, 'Copy/outcomes/research.md'))
  return execFileSync('git', ['-C', vault, 'show', `HEAD:${rel}`], { encoding: 'utf8', env: VAULT_ENV })
}

const pending = (b) => b.tags.pending != null || b.tags.place === 'pending'
const val = (x) => x && (x.text ?? x.label ?? x.heading ?? x.caption)
const blocks = parseDeck(deckText()).filter((b) => !pending(b))
const json = JSON.parse(readFileSync(arg('--json') || join(ROOT, 'src/content/pages/research.json'), 'utf8'))
const got = new Map()
for (const s of json.sections) for (const n of s.children) got.set(n.id, n)

let bad = 0
const fail = (m) => { console.log(`research parity: ${m}`); bad++ }
for (const b of blocks) {
  const g = got.get(b.id)
  if (!g) fail(`${b.id} is in research.md but not in research.json`)
  else if (val(toNode(b)) !== val(g)) fail(`${b.id} words differ`)
}
for (const id of got.keys()) if (!blocks.some((b) => b.id === id)) fail(`${id} is in research.json but not in research.md`)
const order = (ids) => ids.filter((id) => got.has(id) && blocks.some((b) => b.id === id)).join()
if (!bad && order(blocks.map((b) => b.id)) !== order([...got.keys()])) fail('block order differs')
console.log(bad ? `research parity: ${bad} difference(s)` : `research parity: ok (${blocks.length} blocks)`)
process.exit(bad ? 1 : 0)
