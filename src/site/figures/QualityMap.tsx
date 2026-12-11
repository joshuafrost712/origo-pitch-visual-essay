import type { Node } from '../content'
import { Txt } from '../Txt'
import { STATES, StateGlyph, type State } from './StateGlyph'

/**
 * W-03 Part A (A2): the checks map, re-homed from the legacy QualityMap for the checks the deck
 * keeps (under-the-hood.checks.<check>-label and .<check>). Each check's state is the label block's
 * `state` field, carried from the deck's `state:` tag (from the `note` of q-1-1, q-3-2, q-4-3 in
 * essay-content.json at bc23193). The legend reads under-the-hood.qmap.state-*. A check's text sits
 * in a closed <details> under its label, as the legacy map opened it on click; the section heading
 * (checks.heading, "What each check does not reach") already says what the text is, so the legacy
 * per-check kicker is not drawn.
 */
const CHECKS = ['parse', 'gate', 'social']

export function QualityMap({ map }: { map: Map<string, Node> }) {
  const p = 'under-the-hood'
  const stateOf = (id: string): State => {
    const s = map.get(id)?.state
    if (!s || !(STATES as string[]).includes(s)) throw new Error(`checks map: no state on ${id}`)
    return s as State
  }
  return (
    <figure className="fig qm" data-figure="quality-map">
      <ul className="qm-legend">
        {STATES.map((s) => (
          <li key={s} className={`qm-legend-item qm--${s}`}>
            <StateGlyph state={s} />
            <span>
              <Txt map={map} id={`${p}.qmap.state-${s}-label`} field="label" as="strong" className="qm-state" />{' '}
              <Txt map={map} id={`${p}.qmap.state-${s}`} className="qm-legend-text" />
            </span>
          </li>
        ))}
      </ul>
      <ul className="qm-checks">
        {CHECKS.filter((c) => map.has(`${p}.checks.${c}-label`)).map((c) => {
          const state = stateOf(`${p}.checks.${c}-label`)
          return (
            <li key={c} className={`qm-check qm--${state}`}>
              <details>
                <summary>
                  <StateGlyph state={state} />
                  <Txt map={map} id={`${p}.checks.${c}-label`} field="label" className="qm-check-label" />
                </summary>
                <Txt map={map} id={`${p}.checks.${c}`} as="p" />
              </details>
            </li>
          )
        })}
      </ul>
    </figure>
  )
}
