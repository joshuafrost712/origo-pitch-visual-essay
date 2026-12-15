import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Origo site W-02 D1: the page content files, read at render time from ORIGO_CONTENT_ROOT (default
// src/content), the same root the dev content-edit endpoint writes to. Shape matches
// essay-content.json: { sections: [ { id, children: [ { id, <field>: <text> } ] } ] }.
export type Field = 'text' | 'heading' | 'label' | 'caption' | 'note'
// mark / markNote (feedback round 2026-12-10): the word to underline in text / note, e.g. a witness verse.
// state (W-03 A2): a checks-map node's state, from the deck's `state:` tag.
// screen (W-03 Part B, P4.3): a Home block's phone screen ("1" or "2"), from the deck's `screen:` tag.
export type Node = { id: string; href?: string; link?: string; mark?: string; markNote?: string; state?: string; screen?: string } & Partial<Record<Field, string>>
export type DeckName = 'how-it-works' | 'church' | 'under-the-hood' | 'roadmap' | 'voices' | 'contact'
type Doc = { sections: Array<{ id: string; children: Node[] }> }

const root = () => process.env.ORIGO_CONTENT_ROOT || join(process.cwd(), 'src', 'content')

// W-10: 'research' (the index and the reader labels every study shares) and 'research-<slug>' (one
// study's words, from W/Copy/outcomes/<slug>.md).
export function loadPage(page: 'home' | 'site' | 'story' | 'research' | `research-${string}` | DeckName): Map<string, Node> {
  const doc = JSON.parse(readFileSync(join(root(), 'pages', `${page}.json`), 'utf8')) as Doc
  const map = new Map<string, Node>()
  for (const s of doc.sections) for (const n of s.children) map.set(n.id, n)
  return map
}

/** The node's value for `field`; a missing block throws, so a build can never ship a gap. */
export function value(map: Map<string, Node>, id: string, field: Field = 'text'): string {
  const v = map.get(id)?.[field]
  if (typeof v !== 'string') throw new Error(`content block missing: ${id}.${field}`)
  return v
}

/** Prefix a site-root path ("/contact/") with the build's base ("/preview/"). */
export function href(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  return path.startsWith('/') ? `${base}${path}` : path
}
