import type { ReactNode } from 'react'
import type { Node } from '../content'
import { Pipeline } from './Pipeline'
import { TrustDiagram } from './TrustDiagram'
import { QualityMap } from './QualityMap'
import { StateCards } from './StateCards'
import { Shot } from './Shot'
import { Scene, gapBefore, gapAfter, memoryBefore, memoryAfter, briefBefore, briefAfter } from './Scene'
import { CompoundingProblems } from './CompoundingProblems'
import { ResourceSuite } from './ResourceSuite'
import { OpenLocalModels } from './OpenLocalModels'
import { StagePath, roadmapStages } from './StagePath'
import { StepLadder } from './StepLadder'
import poxy from '../../assets/manuscripts/poxy5100-letter.jpg?url'
import workspace from '../../assets/shots/app-workspace.png?url'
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
  if (page === 'how-it-works') {
    const p = 'how-it-works'
    return {
      after: {
        [`${p}.problem.heading`]: <CompoundingProblems map={map} />,
        [`${p}.amplify.body`]: <Scene map={map} prefix={`${p}.gap.fig`} name="scene-gap" before={gapBefore} after={gapAfter} />,
        [`${p}.suite.lead`]: <ResourceSuite map={map} />,
        [`${p}.design.models`]: <OpenLocalModels map={map} />,
        [`${p}.j1.outcome`]: <Shot map={map} id={`${p}.j1.shot`} src={reader} width={1600} height={1000} name="shot-reader" />,
        // Feedback 2026-12-14 (comment 6): 'Who decides' and its figure moved here from Story.
        [`${p}.decides.heading`]: <Scene map={map} prefix={`${p}.decides.fig`} name="scene-brief" before={briefBefore} after={briefAfter} />,
      },
      skip: (id) => /^how-it-works\.problem\.(few|cost|language|ask)$/.test(id) || id === `${p}.amplify.heading` ||
        /^how-it-works\.(gap|suite|models|decides)\.fig\./.test(id) || /^how-it-works\.suite\.(backgrounds|dictionary|encyclopedia)$/.test(id) ||
        id === `${p}.j1.shot`,
    }
  }
  if (page === 'roadmap') {
    return {
      after: {
        'roadmap.dates': <StagePath stages={roadmapStages(map)} />,
        'roadmap.stage4.text': <Scene map={map} prefix="roadmap.stage4.fig" name="scene-memory" before={memoryBefore} after={memoryAfter} />,
        'roadmap.steps.heading': <StepLadder map={map} />,
      },
      skip: (id) => /^roadmap\.stage\d\.(label|milestone)$/.test(id) || id.startsWith('roadmap.stage4.fig.') || /^roadmap\.step\d+\.(label|text)$/.test(id),
    }
  }
  if (page === 'contact' && more.roadmap) {
    // Support has no stage blocks of its own: the path reads Roadmap's four labels (labels only),
    // counted against Support's cap by hand in the build record (A2).
    return { after: { 'contact.who-pays': <StagePath stages={roadmapStages(more.roadmap, true)} /> }, skip: () => false }
  }
  return none
}
