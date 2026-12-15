// The research parity check must fail on each kind of drift (feedback plan 2026-12-15b).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const dir = mkdtempSync(join(tmpdir(), 'parity-'))
const deck = (body) => { const f = join(dir, `d${Math.random()}.md`); writeFileSync(f, body); return f }
const json = (nodes) => { const f = join(dir, `j${Math.random()}.json`); writeFileSync(f, JSON.stringify({ sections: [{ id: 's', children: nodes }] })); return f }
const run = (d, j) => { try { return { code: 0, out: execFileSync('node', ['tools/check-research-parity.mjs', '--deck', d, '--json', j], { encoding: 'utf8' }) } } catch (e) { return { code: e.status, out: e.stdout } } }
const D = '<!-- id: research.a -->\nOne.\n\n<!-- id: research.b src: x -->\nTwo.\n\n<!-- id: research.c pending: W-99 -->\nLater.\n'
const OK = [{ id: 'research.a', text: 'One.' }, { id: 'research.b', text: 'Two.' }]

test('matching deck and JSON pass; pending blocks are ignored', () => assert.equal(run(deck(D), json(OK)).code, 0))
test('changed words fail', () => assert.match(run(deck(D), json([OK[0], { id: 'research.b', text: 'Too.' }])).out, /research\.b words differ/))
test('a block missing from the JSON fails', () => assert.match(run(deck(D), json([OK[0]])).out, /research\.b is in research\.md but not/))
test('a node missing from the deck fails', () => assert.match(run(deck(D), json([...OK, { id: 'research.z', text: 'Z' }])).out, /research\.z is in research\.json but not/))
test('a reordered JSON fails', () => assert.match(run(deck(D), json([OK[1], OK[0]])).out, /block order differs/))
test('a tag with spaces merges blocks, so it fails', () => assert.equal(run(deck(D.replace('src: x', 'src: x (y)')), json(OK)).code, 1))
