import type { Field, Node } from '../content'
import { Txt } from '../Txt'

/**
 * W-03 Part A (A2): the four stages as one bead string, extracted from Home.tsx so Roadmap and
 * Support draw the same path. Home's markup is unchanged (same classes, same order; the root gains
 * only data-figure). Each stage names its label block and the lines under it; a page passes its own
 * blocks (Home its home.stages.*, Roadmap roadmap.stage*.label and .milestone, Support the roadmap
 * labels only), and those blocks render here, never a second time in the text flow.
 */
export type StageLine = { map: Map<string, Node>; id: string; field?: Field; className?: string }
export type Stage = { key: string; label: StageLine; lines: StageLine[] }

const BEADS = ['bead-dark', 'bead-orange', 'bead-red', 'bead-dark']

export function StagePath({ stages }: { stages: Stage[] }) {
  return (
    <div className="bead-path" data-figure="stage-path">
      <svg className="bead-string" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
        <path className="string-h" d="M0 50 H100" vectorEffect="non-scaling-stroke" />
        <path className="string-v" d="M50 0 V100" vectorEffect="non-scaling-stroke" />
      </svg>
      <ol>
        {stages.map((s, i) => (
          <li key={s.key} className="stage">
            <svg className="bead" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
              <circle className={BEADS[i % BEADS.length]} cx="20" cy="20" r="15" />
            </svg>
            <div className="stage-text">
              <Txt map={s.label.map} id={s.label.id} field={s.label.field ?? 'label'} as="h3" />
              {s.lines.map((l) => <Txt key={`${l.id}.${l.field ?? 'text'}`} map={l.map} id={l.id} field={l.field ?? 'text'} as="p" className={l.className} />)}
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** Roadmap's four stages: label and milestone. With `labelsOnly`, the labels alone (Support). */
export function roadmapStages(roadmap: Map<string, Node>, labelsOnly = false): Stage[] {
  return [1, 2, 3, 4].map((n) => ({
    key: `stage${n}`,
    label: { map: roadmap, id: `roadmap.stage${n}.label` },
    lines: labelsOnly ? [] : [{ map: roadmap, id: `roadmap.stage${n}.milestone` }],
  }))
}
