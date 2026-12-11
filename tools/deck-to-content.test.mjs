// W-03 A2: a `state:` tag on a deck marker becomes the node's `state` field, on both the
// verbatim path and the plain path of toNode. Run: node --test tools/deck-to-content.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseDeck, toNode } from './deck-to-content.mjs'

const deck = `<!-- id: qmap.parse new: P3 state: gate -->
The parse check.

<!-- id: qmap.social verbatim: essay-content.json@bc23193#x.text state: social -->
The social check.

<!-- id: qmap.plain new: P3 -->
No state here.
`

test('state tag parses on the plain path', () => {
  const [b] = parseDeck(deck)
  assert.equal(b.tags.state, 'gate')
  assert.equal(toNode(b).state, 'gate')
})

test('state tag parses on the verbatim path', () => {
  const b = parseDeck(deck)[1]
  const n = toNode(b)
  assert.equal(n.state, 'social')
  assert.equal(n.text, 'The social check.')
})

test('no state tag, no state field', () => {
  const n = toNode(parseDeck(deck)[2])
  assert.equal('state' in n, false)
})
