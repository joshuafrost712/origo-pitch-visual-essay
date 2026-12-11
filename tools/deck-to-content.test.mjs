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

test('W-03 Part B: a screen tag becomes the node field screen, on plain and verbatim blocks', () => {
  const [plain, verb] = parseDeck('<!-- id: home.hero.headline screen: 1 -->\nA headline.\n\n<!-- id: home.voice.quote screen: 2 verbatim: x.json#a.text -->\nA quote.\n')
  assert.equal(toNode(plain).screen, '1')
  assert.equal(toNode(verb).screen, '2')
  assert.equal(toNode(verb).text, 'A quote.')
  assert.equal(toNode(parseDeck('<!-- id: a.b -->\nNo tag.\n')[0]).screen, undefined)
})
