import type { ReactNode } from 'react'
import { value, type Node } from '../content'
import { Txt } from '../Txt'
import { Book, Card, Chip, Flow, Person, Store } from './parts'

/**
 * W-03 Part A (A2): the before/after scenes, re-homed from the legacy VisionScene. Every word comes
 * from the page's `<prefix>.*` deck blocks: before-label, before-caption, after-label,
 * after-caption, an optional title, and the alt (the figure's aria-label, never a visually hidden
 * element, so the density check does not count it). The drawings are the legacy static frames
 * (the strongest single frame: hollow ghosts beside the filled result).
 */
export function Scene({ map, prefix, name, before, after }: { map: Map<string, Node>; prefix: string; name: string; before: ReactNode; after: ReactNode }) {
  return (
    <figure className="fig scene" data-figure={name} role="img" aria-label={value(map, `${prefix}.alt`)}>
      {map.has(`${prefix}.title`) && <Txt map={map} id={`${prefix}.title`} as="p" className="fig-title" />}
      <div className="scene-lanes">
        <div className="scene-lane">
          <Txt map={map} id={`${prefix}.before-label`} field="label" as="p" className="scene-label" />
          {before}
          <Txt map={map} id={`${prefix}.before-caption`} as="p" className="scene-caption" />
        </div>
        <div className="scene-lane scene-lane--with">
          <Txt map={map} id={`${prefix}.after-label`} field="label" as="p" className="scene-label" />
          {after}
          <Txt map={map} id={`${prefix}.after-caption`} as="p" className="scene-caption" />
        </div>
      </div>
    </figure>
  )
}

const VB = '0 0 300 200'
const Svg = ({ children }: { children: ReactNode }) => (
  <svg viewBox={VB} className="scene-svg" aria-hidden="true" focusable="false">{children}</svg>
)

// Scene 1, the research gap: two dictionaries and a dozen databases, against one collated corpus.
const S1 = [24, 66, 108, 150]
export const gapBefore = (
  <Svg>
    <Person x={26} y={100} />
    <Book x={48} y={54} />
    <Book x={66} y={54} />
    {S1.map((y) => <Chip key={y} x={100} y={y} tone="lost" />)}
    <Card x={200} y={71} empty />
  </Svg>
)
export const gapAfter = (
  <Svg>
    <Person x={26} y={100} />
    <Store x={52} y={74} />
    {[46, 86, 126].map((y) => <Flow key={`f${y}`} d={`M 100 100 C 116 100 118 ${y + 9} 130 ${y + 9}`} />)}
    {[46, 86, 126].map((y) => <Chip key={`c${y}`} x={132} y={y} tone="confirmed" />)}
    <line x1={186} y1={34} x2={186} y2={166} className="sc-gate" />
    <Card x={200} y={64} w={86} h={72} cells={2} />
  </Svg>
)

// Scene 2, research briefs: hours of gathering before the thinking starts, against a brief that
// gathers and leaves the reading where it belongs.
const S2 = [12, 40, 68, 96, 124, 152]
export const briefBefore = (
  <Svg>
    <line x1={30} y1={10} x2={30} y2={186} className="sc-clock" />
    {S2.map((y) => <Chip key={y} x={44} y={y} w={64} tone="lost" />)}
    <Card x={196} y={71} empty />
  </Svg>
)
export const briefAfter = (
  <Svg>
    <Card x={12} y={14} w={74} h={40} />
    {[56, 96, 136].map((y) => <Flow key={`f${y}`} d={`M 50 58 C 50 ${y} 78 ${y + 9} 106 ${y + 9}`} />)}
    {[56, 96, 136].map((y) => <Chip key={`c${y}`} x={108} y={y} tone="confirmed" />)}
    <line x1={168} y1={20} x2={168} y2={180} className="sc-gate" />
    <Card x={182} y={26} w={102} h={62} cells={3} />
    <Card x={182} y={110} w={102} h={62} cells={3} />
  </Svg>
)

// Scene 4, the team's memory: one person's notes on one laptop, against verse-tagged notes from
// every session in the team's database.
export const memoryBefore = (
  <Svg>
    <Person x={30} y={100} />
    <path d="M 46 100 H 82" className="sc-flow sc-flow--faint" />
    <Chip x={86} y={91} w={56} tone="lost" />
    <Card x={196} y={71} empty />
  </Svg>
)
export const memoryAfter = (
  <Svg>
    {[42, 100, 158].map((y) => <Person key={`u${y}`} x={24} y={y} r={10} />)}
    {[42, 100, 158].map((y) => <Flow key={`f${y}`} d={`M 38 ${y} C 66 ${y} 74 100 104 100`} />)}
    <Chip x={92} y={10} w={40} h={16} tone="confirmed" />
    <Chip x={138} y={10} w={40} h={16} tone="confirmed" />
    <Flow d="M 112 28 V 66" />
    <Flow d="M 158 28 V 66" />
    <Store x={108} y={68} w={62} h={64} />
    <Flow d="M 170 100 H 196" />
    <Card x={200} y={68} w={86} h={66} cells={3} />
  </Svg>
)
