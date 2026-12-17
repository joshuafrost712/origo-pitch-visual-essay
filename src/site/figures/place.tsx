import type { ReactNode } from 'react'
import type { Node } from '../content'
import { Pipeline } from './Pipeline'
import { TrustDiagram } from './TrustDiagram'
import { QualityMap } from './QualityMap'
import { StateCards } from './StateCards'
import { Shot } from './Shot'
import { Scene, gapBefore, gapAfter, memoryBefore, memoryAfter } from './Scene'
import { CompoundingProblems } from './CompoundingProblems'
import { ResourceSuite } from './ResourceSuite'
import { OpenLocalModels } from './OpenLocalModels'
import { StagePath, roadmapStages } from './StagePath'
import { StepLadder } from './StepLadder'
import { OrigoParts } from './OrigoParts'
import { MockUp, RoadmapLanes, SampleExchange, TextsFlow } from './NewFigs'
import { PersonaTabs } from './PersonaTabs'
import { CommentaryCounts } from './CommentaryCounts'
import { PullQuote, firstSentence } from './PullQuote'
import poxy from '../../assets/manuscripts/poxy5100-letter.jpg?url'
import workspace from '../../assets/shots/app-workspace.png?url'
import artistry from '../../assets/shots/artistry-mark1.png?url'
import reader from '../../assets/shots/search-reader.png?url'

/**
 * W-03 Part A (A2): where each figure sits on a deck page, and which blocks it consumes. A figure
 * renders after the block named as its key; a consumed block renders only inside its figure, never
 * a second time in the text flow. Story lays out its own figures (Story.tsx), Home its own (Home.tsx).
 */
export type Placement = { after: Record<string, ReactNode>; skip: (id: string) => boolean }

export function placeFigures(page: string, map: Map<string, Node>, more: Record<string, Map<string, Node>> = {}): Placement {
  const none: Placement = { after: {}, skip: () => false }
  if (page === 'under-the-hood') {
    const p = 'under-the-hood'
    return {
      after: {
        [`${p}.corpus.what`]: <Pipeline map={map} />,
        [`${p}.corpus.size`]: <Shot map={map} id={`${p}.ms.poxy-credit`} field="label" src={poxy} width={800} height={2229} name="poxy" className="shot--tall" />,
        [`${p}.corpus.languages`]: <Shot map={map} id={`${p}.shot.workspace`} src={workspace} width={2880} height={1800} name="shot-workspace" />,
        [`${p}.licence.policy`]: <TrustDiagram map={map} />,
        [`${p}.state.heading`]: <StateCards map={map} />,
        [`${p}.checks.count`]: <QualityMap map={map} />,
      },
      skip: (id) => /^under-the-hood\.(pipeline|trust|qmap)\./.test(id) ||
        /^under-the-hood\.checks\.(parse|gate|social)(-label)?$/.test(id) ||
        /^under-the-hood\.state\.(now|rest)-/.test(id) ||
        id === `${p}.ms.poxy-credit` || id === `${p}.shot.workspace`,
    }
  }
  if (page === 'church') {
    const p = 'church'
    return {
      after: {
        [`${p}.need.p1`]: <CommentaryCounts map={map} />,
        // Plan 2026-12-17: "What makes Origo books different" moved above the witness story, which left
        // 2,334 px of text at 390 between the persona photos and the app screenshot (cap 1,688). A pull
        // quote of design.plain's own first sentence splits it and adds no words.
        [`${p}.design.checked`]: <PullQuote text={firstSentence(map.get(`${p}.design.plain`)?.text)} />,
        [`${p}.suite.lead`]: <ResourceSuite map={map} page={p} />,
        [`${p}.problem.heading`]: <CompoundingProblems map={map} page={p} />,
        [`${p}.j1.outcome`]: <Shot map={map} id={`${p}.j1.shot`} src={reader} width={1600} height={1000} name="shot-reader" />,
        // Feedback 2026-12-15b item 8, reworked by plan 2026-12-17 item B: the personas as tabs (PersonaTabs),
        // each with its photograph; the section's paragraphs and tab labels render only inside it.
        [`${p}.people.lead`]: <PersonaTabs map={map} />,
        [`${p}.teams.oral`]: <Scene map={map} prefix={`${p}.gap.fig`} name="scene-gap" before={gapBefore} after={gapAfter} />,
      },
      skip: (id) => /^church\.(gap|decides|people|need)\.fig\./.test(id) || /^church\.people\.(tab\.\w+|translators|teams|pastors|listeners|scholars)$/.test(id) || /^church\.problem\.(few|cost|language|ask)$/.test(id) || /^church\.suite\.fig\./.test(id) ||
        /^church\.suite\.(backgrounds|dictionary|encyclopedia)$/.test(id) || id === `${p}.j1.shot`,
    }
  }
  if (page === 'how-it-works') {
    const p = 'how-it-works'
    return {
      after: {
        [`${p}.lead`]: <OrigoParts story={map} prefix={`${p}.parts.fig`} />,
        [`${p}.texts.search`]: <TextsFlow map={map} />,
        [`${p}.tools.body`]: <Shot map={map} id={`${p}.tools.shot`} src={artistry} width={1600} height={1000} name="shot-artistry" />,
        [`${p}.resources.later`]: <MockUp map={map} id={`${p}.resources.fig`} name="dictionary-entry" />,
        [`${p}.ai.body`]: <SampleExchange map={map} prefix={`${p}.ai.sample`} />,
        [`${p}.ai.models`]: <OpenLocalModels map={map} />,
      },
      skip: (id) => /^how-it-works\.(parts|texts|gap|decides|models|ai\.sample)\.fig\./.test(id) ||
        id === `${p}.tools.shot` || id === `${p}.resources.fig`,
    }
  }
  if (page === 'roadmap') {
    return {
      after: {
        // Plan 2026-12-17 (comment 1): "Three roadmaps, one story" moved here from /how-it-works/.
        'roadmap.lanes.body': <RoadmapLanes map={map} />,
        'roadmap.dates': <StagePath stages={roadmapStages(map)} />,
        'roadmap.stage4.text': <Scene map={map} prefix="roadmap.stage4.fig" name="scene-memory" before={memoryBefore} after={memoryAfter} />,
        'roadmap.steps.heading': <StepLadder map={map} />,
      },
      skip: (id) => /^roadmap\.stage\d\.(label|milestone)$/.test(id) || id.startsWith('roadmap.lanes.fig.') || id.startsWith('roadmap.stage4.fig.') || /^roadmap\.step\d+\.(label|text)$/.test(id),
    }
  }
  if (page === 'contact' && more.roadmap) {
    // Support has no stage blocks of its own: the path reads Roadmap's four labels (labels only),
    // counted against Support's cap by hand in the build record (A2).
    return { after: { 'contact.who-pays': <StagePath stages={roadmapStages(more.roadmap, true)} /> }, skip: () => false }
  }
  return none
}
