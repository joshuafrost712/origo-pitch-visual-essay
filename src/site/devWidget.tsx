import { Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'

// Origo site W-02 D1: the dev feedback widget as an island on the static pages, under `astro dev`
// only (astro.config.ts injects it only for the dev command). The legacy app mounts its own copy.
const Root = lazy(() => import('../devfeedback/DevFeedbackRoot').then((m) => ({ default: m.DevFeedbackRoot })))
function mount() {
  const host = document.createElement('div')
  host.id = 'dev-feedback-root'
  document.body.appendChild(host)
  createRoot(host).render(
    <Suspense fallback={null}>
      <Root />
    </Suspense>,
  )
}

if (!document.body.classList.contains('legacy-body')) mount()
