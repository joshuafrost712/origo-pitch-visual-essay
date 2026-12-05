// Origo site W-07 D3: the build-time chokepoint. src/pages/witness.astro calls validateWitness()
// before rendering; any throw fails `npm run build`, so no deploy can ship a passage without its
// licence line, secondary-literature text, a citation without its record, or a field outside the
// export's allowlist (contract origo-site/W-07/c1, mutations w07-licence-drop, w07-secondary-text,
// w07-internal-leak).

export type Licence = { status: 'open' | 'withheld'; line?: string; source?: string; reason?: string }
export type Pair = { locus: string; original: string | null; translation: string | null; lxx?: string | null }
export type Passage = {
  id: string
  collection: string
  work: string
  chapter: number | string | null
  edition: string | null
  licences: Partial<Record<'original' | 'translation' | 'lxx', Licence>>
  pairs: Pair[]
  author?: string
  year?: number | string | null
  metadata_only?: boolean
}
export type Citation = { n: number; id: string; label: string; anchor: string | null; verses: string[]; layer: 'original' | 'lxx' | null; kind: 'link' | 'plain' }
export type Report = { title: string; date: string; question: string; body: string; citations: Citation[] }
export type Stamp = { exported_at: string }

const ALLOW = {
  report: ['body', 'citations', 'date', 'question', 'title'],
  citation: ['anchor', 'id', 'kind', 'label', 'layer', 'n', 'verses'],
  passage: ['author', 'chapter', 'collection', 'edition', 'id', 'licences', 'metadata_only', 'pairs', 'work', 'year'],
  pair: ['locus', 'lxx', 'original', 'translation'],
  licence: ['line', 'reason', 'source', 'status'],
  licences: ['lxx', 'original', 'translation'],
}

function allow(obj: object, keys: string[], where: string) {
  for (const k of Object.keys(obj)) if (!keys.includes(k)) throw new Error(`field not allowed: ${k} (${where})`)
}

export function validateWitness(report: Report, passages: Record<string, Passage>) {
  allow(report, ALLOW.report, 'report')
  const markers = new Set([...report.body.matchAll(/⟦c(\d+)⟧/g)].map((m) => Number(m[1])))
  for (const c of report.citations) {
    allow(c, ALLOW.citation, `citation ${c.n}`)
    if (!passages[c.id]) throw new Error(`citation without passage: ${c.n}`)
    if (!markers.has(c.n)) throw new Error(`citation without marker: ${c.n}`)
  }
  for (const n of markers) if (!report.citations.some((c) => c.n === n)) throw new Error(`marker without citation: ${n}`)
  for (const [id, p] of Object.entries(passages)) {
    allow(p, ALLOW.passage, id)
    allow(p.licences, ALLOW.licences, `${id} licences`)
    for (const l of Object.values(p.licences)) if (l) allow(l, ALLOW.licence, `${id} licence`)
    const secondary = p.collection === 'secondary-literature' || id.startsWith('secondary-literature.')
    for (const pair of p.pairs) {
      allow(pair, ALLOW.pair, `${id} ${pair.locus}`)
      for (const layer of ['original', 'translation', 'lxx'] as const) {
        const text = pair[layer]
        if (text == null || text === '') continue
        if (secondary) throw new Error(`secondary text: ${id}`)
        const lic = p.licences[layer]
        if (!lic || lic.status !== 'open' || !lic.line) throw new Error(`licence missing: ${id} ${layer}`)
      }
    }
    if (secondary && (!p.metadata_only || p.pairs.length)) throw new Error(`secondary text: ${id}`)
  }
}
