import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Passage, Report, Stamp } from './validate'

// Origo site W-10 D3: the studies, read at build time from tools/studies/*.json (one file per study,
// so adding a study edits no shared list) and their exports in src/content/generated/research/<slug>/.
export type Study = { slug: string; route: string; title_block: string; panel_heading?: 'label'; legacy_anchors?: number; whole_verse_fallbacks?: Array<{ n: number; reason: string }> }

const cwd = () => process.cwd()
const content = () => process.env.ORIGO_CONTENT_ROOT || join(cwd(), 'src', 'content')

export function loadStudies(): Study[] {
  const dir = join(cwd(), 'tools', 'studies')
  return readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')) as Study)
}

/** A study is built only when its export and its words exist; check-research.mjs fails on any that is not. */
export function isBuildable(s: Study): boolean {
  return existsSync(join(content(), 'generated', 'research', s.slug, 'report.json')) && existsSync(join(content(), 'pages', `research-${s.slug}.json`))
}

export function loadExport(slug: string): { report: Report; passages: Record<string, Passage>; stamp: Stamp } {
  const dir = join(content(), 'generated', 'research', slug)
  const read = (f: string) => JSON.parse(readFileSync(join(dir, f), 'utf8'))
  return { report: read('report.json'), passages: read('passages.json'), stamp: read('stamp.json') }
}
