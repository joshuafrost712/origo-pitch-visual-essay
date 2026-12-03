import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '../App'
import '../essay.css'

// Origo site W-02 D1: the old single-page app, kept whole at /legacy/ (src/pages/legacy.astro) as
// one client-only island, so W-03 has the old site beside the new one. Mounted from a bundled
// module script rather than a `client:only` directive, whose bootstrap is an inline script the
// site's CSP blocks.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
