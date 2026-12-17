import type { Node } from '../content'
import { Txt } from '../Txt'
import { LinkedTxt } from '../LinkedTxt'
import { PersonaPhoto } from './PersonaPhoto'

/**
 * Plan 2026-12-17, item B (feedback comment 5): "Who it serves" works like the tabs on global.sil.org:
 * one tab per persona over a wide photo, the persona's paragraph in a card on the photo.
 * Server HTML is the no-JS form: five sections stacked (photo, then text) and the tab bar `hidden`.
 * src/scripts/persona-tabs.ts turns it into an ARIA tablist at 600 px and wider, and back below.
 * Each photo keeps its own data-figure="persona-photo" (credit only), so the paragraphs stay prose.
 */
export const PERSONAS: [string, string][] = [
  ['translators', 'proof-team'], ['teams', 'persona-teams'], ['pastors', 'persona-pastors'],
  ['listeners', 'persona-listeners'], ['scholars', 'persona-scholars'],
]

export function PersonaTabs({ map }: { map: Map<string, Node> }) {
  return (
    <div className="persona-tabs" data-persona-tabs="">
      <div className="persona-tabs-bar" hidden>
        {PERSONAS.map(([k]) => (
          <button key={k} type="button" id={`persona-tab-${k}`} aria-controls={`persona-${k}`}>
            <Txt map={map} id={`church.people.tab.${k}`} />
          </button>
        ))}
      </div>
      {PERSONAS.map(([k, file]) => (
        <section key={k} className="persona-panel" id={`persona-${k}`}>
          <PersonaPhoto map={map} k={k} file={file} />
          <div className="persona-card"><LinkedTxt map={map} id={`church.people.${k}`} /></div>
        </section>
      ))}
    </div>
  )
}
