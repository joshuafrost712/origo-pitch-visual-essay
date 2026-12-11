import type { Node } from '../content'
import { Txt } from '../Txt'

/**
 * W-03 Part A (A2): the steps beneath stages 1 and 2 as a ladder of labels (roadmap.step1 to
 * step7 .label). Each rung's text block sits in a closed <details> under its label, so the steps'
 * words stay on the page while the figure's visible words stay within its budget.
 */
export function StepLadder({ map }: { map: Map<string, Node> }) {
  const steps = [...map.keys()].filter((k) => /^roadmap\.step\d+\.label$/.test(k))
  return (
    <figure className="fig ladder" data-figure="step-ladder">
      <ol className="ladder-rungs">
        {steps.map((label) => (
          <li key={label} className="ladder-rung">
            <details>
              <summary><Txt map={map} id={label} field="label" /></summary>
              <Txt map={map} id={label.replace(/\.label$/, '.text')} as="p" />
            </details>
          </li>
        ))}
      </ol>
    </figure>
  )
}
