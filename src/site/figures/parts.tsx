/**
 * W-03 Part A (A1): the scene vocabulary, moved (not imported) from src/illustrations/sceneParts.tsx
 * at bc23193, so no figure reaches the legacy components (A5 item 6).
 *
 * Two changes from the legacy grammar. The scenes draw only their static frame (no client script;
 * motion, where there is any, is CSS on the figure). And a record that was never made is drawn as a
 * hollow grey outline, not a dashed one: the new site's tell 5 refuses stroke-dasharray, so the
 * "not a real record" mark moved from the dash to the hollow outline. Chips stay textless: invented
 * sample text would look like real evidence.
 */

export type Tone = 'lost' | 'kept' | 'confirmed'

/** One note, as a small rounded card with two rules where writing would be. */
export function Chip({ x, y, tone = 'kept', w = 42, h = 18 }: { x: number; y: number; tone?: Tone; w?: number; h?: number }) {
  return (
    <g className={`sc-chip sc-chip--${tone}`}>
      <rect x={x} y={y} width={w} height={h} rx={5} className="sc-chip__body" />
      <rect x={x + 6} y={y + 5} width={w - 15} height={2} rx={1} className="sc-chip__rule" />
      <rect x={x + 6} y={y + 10} width={w - 23} height={2} rx={1} className="sc-chip__rule" />
    </g>
  )
}

/** The line a note travels along, drawn in full. */
export function Flow({ d }: { d: string }) {
  return <path d={d} className="sc-flow" />
}

/** A compiled result. `empty` is the outline with nothing in it. */
export function Card({ x, y, w = 92, h = 58, cells = 0, empty = false }: { x: number; y: number; w?: number; h?: number; cells?: number; empty?: boolean }) {
  return (
    <g className={`sc-card ${empty ? 'sc-card--empty' : ''}`}>
      <rect x={x} y={y} width={w} height={h} rx={7} className="sc-card__body" />
      <rect x={x + 9} y={y + 11} width={Math.min(42, w - 26)} height={4} rx={2} className="sc-card__title" />
      {Array.from({ length: cells }, (_, i) => (
        <rect key={i} x={x + 9 + i * 25} y={y + 24} width={20} height={20} rx={4} className={`sc-card__cell sc-card__cell--${i}`} />
      ))}
    </g>
  )
}

/** A person: a filled dome under a head, never a stroked arc (which reads as a frown). */
export function Person({ x, y, r = 11 }: { x: number; y: number; r?: number }) {
  return (
    <g className="sc-person">
      <circle cx={x} cy={y} r={r} className="sc-person__body" />
      <circle cx={x} cy={y - r * 0.24} r={r * 0.3} className="sc-person__head" />
      <path d={`M ${x - r * 0.56} ${y + r * 0.6} Q ${x} ${y + r * 0.04} ${x + r * 0.56} ${y + r * 0.6} Z`} className="sc-person__torso" />
    </g>
  )
}

/** A book spine. */
export function Book({ x, y, h = 44, w = 13 }: { x: number; y: number; h?: number; w?: number }) {
  return (
    <g className="sc-book">
      <rect x={x} y={y} width={w} height={h} rx={2} className="sc-book__body" />
      <rect x={x + 3} y={y + 6} width={w - 6} height={2} rx={1} className="sc-book__band" />
      <rect x={x + 3} y={y + h - 10} width={w - 6} height={2} rx={1} className="sc-book__band" />
    </g>
  )
}

/** The database glyph. */
export function Store({ x, y, w = 46, h = 52 }: { x: number; y: number; w?: number; h?: number }) {
  const rx = w / 2
  const ry = 7
  return (
    <g className="sc-store">
      <path d={`M ${x} ${y + ry} v ${h - ry * 2} a ${rx} ${ry} 0 0 0 ${w} 0 v ${-(h - ry * 2)}`} className="sc-store__body" />
      <ellipse cx={x + rx} cy={y + ry} rx={rx} ry={ry} className="sc-store__lid" />
      <path d={`M ${x} ${y + h * 0.42} a ${rx} ${ry} 0 0 0 ${w} 0`} className="sc-store__band" />
      <path d={`M ${x} ${y + h * 0.68} a ${rx} ${ry} 0 0 0 ${w} 0`} className="sc-store__band" />
    </g>
  )
}
