#!/usr/bin/env node
// W-03 Part B (D4, P4.2, criterion 9): every node of the old essay has a new home or a stated reason.
//   node tools/check-legacy-map.mjs [--list]
// Reads essay-content.json at bc23193 (tag legacy-essay) through git, never the working tree, and
// tools/legacy-map.json. Fails with "unmapped node: <id>" for a node with no entry, "mapped block
// missing: <node> -> <block>" for a block id no page content file holds, "empty reason: <id>" for a
// bare "dropped:", and "stale entry: <id>" for an entry naming no node. --list prints the dropped
// list (the worklist Joshua sees with the preview). Needs the git object, so the pre-push hook
// 45-legacy-map.sh runs it; it is not a CI step.
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const fails = []
const fail = (l) => { fails.push(l); console.log(l) }
let raw
try { raw = execFileSync('git', ['show', 'bc23193:src/content/essay-content.json'], { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }) }
catch { console.log('legacy commit bc23193 not found (fetch the legacy-essay tag)'); process.exit(2) }
const ids = []
const walk = (n) => { if (n && typeof n === 'object') { if (n.id) ids.push(n.id); for (const c of n.children || []) walk(c) } }
for (const s of JSON.parse(raw).sections) walk(s)
const map = JSON.parse(readFileSync('tools/legacy-map.json', 'utf8')).map
const blocks = new Set()
for (const f of readdirSync('src/content/pages').filter((f) => f.endsWith('.json'))) {
  for (const s of JSON.parse(readFileSync(join('src/content/pages', f), 'utf8')).sections) for (const n of s.children) blocks.add(n.id)
}
const dropped = []
let mapped = 0
for (const id of ids) {
  const v = map[id]
  if (v == null) { fail(`unmapped node: ${id}`); continue }
  if (v.startsWith('dropped:')) {
    if (!v.slice(8).trim()) fail(`empty reason: ${id}`)
    dropped.push(`${id}: ${v.slice(8).trim()}`)
  } else if (!blocks.has(v)) fail(`mapped block missing: ${id} -> ${v}`)
  else mapped++
}
for (const id of Object.keys(map)) if (!ids.includes(id)) fail(`stale entry: ${id}`)
console.log(`legacy nodes: ${ids.length}; mapped: ${mapped}; dropped: ${dropped.length}`)
if (process.argv.includes('--list')) for (const l of dropped) console.log(`dropped: ${l}`)
console.log(fails.length ? `legacy map: ${fails.length} failing line(s)` : 'legacy map: ok')
process.exit(fails.length ? 1 : 0)
