import { value, type Node } from '../content'
import { Txt } from '../Txt'

/**
 * Copy draft 2026-12-15: four plain figures, every word from `<prefix>.*` deck blocks.
 * SampleExchange (home.sample.fig, how-it-works.ai.sample), TextsFlow (how-it-works.texts.fig),
 * RoadmapLanes (roadmap.lanes.fig; moved from how-it-works in plan 2026-12-17) and MockUp (a captioned placeholder frame for a
 * screenshot or mock-up still to be made; no words inside the frame).
 */
export function SampleExchange({ map, prefix }: { map: Map<string, Node>; prefix: string }) {
  return (
    <figure className="fig exchange" data-figure="sample-exchange" role="img" aria-label={value(map, `${prefix}.alt`)}>
      <Txt map={map} id={`${prefix}.question`} as="p" className="exchange-q" />
      <div className="exchange-a">
        <Txt map={map} id={`${prefix}.answer`} as="p" />
        <ul className="exchange-sources">
          {['john', 'isa', 'docs'].map((k) => <li key={k}><Txt map={map} id={`${prefix}.source-${k}`} /></li>)}
        </ul>
      </div>
      <Txt map={map} id={`${prefix}.caption`} as="figcaption" className="exchange-caption" />
    </figure>
  )
}

const Arrow = () => (
  <svg className="flow-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3v15M6 12l6 6 6-6" /></svg>
)

export function TextsFlow({ map }: { map: Map<string, Node> }) {
  const p = 'how-it-works.texts.fig'
  return (
    <figure className="fig flow" data-figure="texts-flow" role="img" aria-label={value(map, `${p}.alt`)}>
      <Txt map={map} id={`${p}.sources`} as="p" className="flow-step" />
      <Arrow />
      <Txt map={map} id={`${p}.store`} as="p" className="flow-step flow-step--store" />
      <Arrow />
      <ul className="flow-layers">
        {['labels', 'analysis', 'parallel'].map((k) => <li key={k}><Txt map={map} id={`${p}.${k}`} /></li>)}
      </ul>
    </figure>
  )
}

export function RoadmapLanes({ map, prefix = 'roadmap.lanes.fig' }: { map: Map<string, Node>; prefix?: string }) {
  const p = prefix
  return (
    <figure className="fig lanes" data-figure="roadmap-lanes" role="img" aria-label={value(map, `${p}.alt`)}>
      {['texts', 'tools', 'resources'].map((k) => (
        <div key={k} className="lane">
          <Txt map={map} id={`${p}.${k}`} as="p" className="lane-name" />
          <div className="lane-cells">
            <div className="lane-cell lane-cell--now">
              <Txt map={map} id={`${p}.now`} as="p" className="lane-tag" />
              <Txt map={map} id={`${p}.${k}-now`} as="p" />
            </div>
            <div className="lane-cell">
              <Txt map={map} id={`${p}.next`} as="p" className="lane-tag" />
              <Txt map={map} id={`${p}.${k}-next`} as="p" />
            </div>
          </div>
        </div>
      ))}
    </figure>
  )
}

export function MockUp({ map, id, name }: { map: Map<string, Node>; id: string; name: string }) {
  return (
    <figure className="fig mockup" data-figure={name}>
      <div className="mockup-frame" aria-hidden="true">
        <span className="mockup-bar mockup-bar--head" />
        <span className="mockup-bar" /><span className="mockup-bar mockup-bar--mid" /><span className="mockup-bar" />
        <span className="mockup-bar mockup-bar--head" />
        <span className="mockup-bar mockup-bar--mid" /><span className="mockup-bar" />
      </div>
      <Txt map={map} id={id} as="figcaption" className="shot-caption" />
    </figure>
  )
}
