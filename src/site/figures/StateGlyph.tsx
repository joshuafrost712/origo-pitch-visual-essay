/**
 * The checks map's non-colour channel for a state: a drawn shape, never a character (the avoid list
 * counts pictographs). Verified is a filled disc with a tick, partial a half disc, fix planned an
 * empty ring, planned a small dot.
 */
export type State = 'verified' | 'partial' | 'gap' | 'planned'
export const STATES: State[] = ['verified', 'partial', 'gap', 'planned']

export function StateGlyph({ state }: { state: State }) {
  return (
    <svg className={`qm-glyph qm-glyph--${state}`} viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
      {state === 'verified' && <><circle cx="10" cy="10" r="8" className="qm-fill" /><path d="M6 10.5l2.6 2.6L14 7.6" className="qm-tick" /></>}
      {state === 'partial' && <><circle cx="10" cy="10" r="7.5" className="qm-ring" /><path d="M10 2.5a7.5 7.5 0 0 1 0 15Z" className="qm-fill" /></>}
      {state === 'gap' && <circle cx="10" cy="10" r="7.5" className="qm-ring" />}
      {state === 'planned' && <circle cx="10" cy="10" r="3" className="qm-fill" />}
    </svg>
  )
}
