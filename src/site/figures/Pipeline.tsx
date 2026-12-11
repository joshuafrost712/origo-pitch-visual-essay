import type { Node } from '../content'
import { Txt } from '../Txt'
import { Arrow } from './Arrow'

/** Small stroke glyphs for the five pipeline stages, moved from src/illustrations/Pipeline.tsx (bc23193). */
function Glyph({ n }: { n: number }) {
  const c = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  const paths: Record<number, React.ReactNode> = {
    1: <path {...c} d="M9 5h16a3 3 0 0 1 0 6M9 5a3 3 0 0 0-3 3v16a3 3 0 0 0 3 3h13a3 3 0 0 0 3-3V8M11 13h8M11 18h8M11 23h5" />,
    2: <><path {...c} d="M6 8h20M6 14h20M6 20h12M6 26h16" /><path {...c} d="M10 5v6M18 5v6M26 5v6" opacity="0.55" /></>,
    3: <><rect {...c} x="4" y="6" width="11" height="20" rx="2" /><rect {...c} x="17" y="6" width="11" height="20" rx="2" /><path {...c} d="M7 12h5M7 17h5M20 12h5M20 17h5" opacity="0.6" /></>,
    4: <><path {...c} d="M5 14V6h8l13 13-8 8L5 14Z" /><circle {...c} cx="10.5" cy="11.5" r="1.6" /></>,
    5: <><circle {...c} cx="8" cy="8" r="2.6" /><circle {...c} cx="24" cy="10" r="2.6" /><circle {...c} cx="12" cy="24" r="2.6" /><circle {...c} cx="25" cy="23" r="2.6" /><path {...c} d="M10.4 9.2 21.6 9.6M9.2 10.4l2 11M14.4 22.8l8-0.5M22.6 12.3l1.7 8.2" opacity="0.6" /></>,
  }
  return <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" focusable="false">{paths[n]}</svg>
}

/**
 * W-03 Part A (A2): the five corpus stages, re-homed from the legacy Pipeline. Words from
 * under-the-hood.pipeline.title and .s1 to .s5 (verbatim from pipeline-title, pipeline-s1 to s5).
 * The legacy strip lit up by script; here each stage settles in by CSS view timeline only.
 */
export function Pipeline({ map }: { map: Map<string, Node> }) {
  const p = 'under-the-hood.pipeline'
  return (
    <figure className="fig pipeline" data-figure="pipeline">
      <Txt map={map} id={`${p}.title`} field="label" as="figcaption" className="fig-title" />
      <ol className="pipeline-row">
        {[1, 2, 3, 4, 5].map((n) => (
          <li key={n} className="pipeline-stage" style={{ '--i': n - 1 } as React.CSSProperties}>
            <span className="pipeline-glyph"><Glyph n={n} /></span>
            <Txt map={map} id={`${p}.s${n}`} field="label" className="pipeline-label" />
            {n < 5 && <Arrow />}
          </li>
        ))}
      </ol>
    </figure>
  )
}
