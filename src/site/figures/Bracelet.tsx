import { value, type Node } from '../content'

/**
 * W-03 Part A (A2): the bracelet drawing in the Story panel's photo slot, moved from
 * src/illustrations/Bracelet.tsx (bc23193) until the photograph lands (W-02/6), when the photograph
 * and its caption replace it in the same slot. Its label is story.bracelet.photo-alt; no caption,
 * because story.bracelet.photo-caption describes the photograph. Bead colours are the site's tokens.
 */
const BEADS = Array.from({ length: 26 }, (_, i) => {
  const a = (i / 26) * Math.PI * 2
  const wobble = Math.sin(i * 2.7) * 4 + Math.cos(i * 1.3) * 3
  const r = (n: number) => Math.round(n * 10) / 10
  return {
    x: r(160 + Math.cos(a) * (118 + wobble)),
    y: r(110 + Math.sin(a) * (86 + wobble * 0.7)),
    r: r(10.5 + Math.sin(i * 1.9) * 1.4),
    c: ['bead-dark', 'bead-orange', 'bead-red'][i % 3],
  }
})

export function Bracelet({ story }: { story: Map<string, Node> }) {
  return (
    <figure className="fig bracelet" data-figure="bracelet" role="img" aria-label={value(story, 'story.bracelet.photo-alt')}>
      <svg viewBox="0 0 320 220" aria-hidden="true" focusable="false">
        <ellipse cx="160" cy="110" rx="118" ry="86" className="bracelet-cord" />
        <path d="M 278 110 q 14 6 20 18 M 278 110 q 16 -2 24 6" className="bracelet-cord" />
        {BEADS.map((b, i) => (
          <g key={i}>
            <circle cx={b.x} cy={b.y} r={b.r} className={b.c} />
            <circle cx={b.x - b.r * 0.3} cy={b.y - b.r * 0.35} r={b.r * 0.28} className="bead-shine" />
          </g>
        ))}
      </svg>
    </figure>
  )
}
