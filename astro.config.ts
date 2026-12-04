import { fileURLToPath } from 'node:url'
import { defineConfig } from 'astro/config'
import type { AstroIntegration } from 'astro'
import react from '@astrojs/react'
import { contentEditEndpoint, feedbackInbox } from './dev-plugins'

// Origo site W-02 D1. Every page is rendered to static HTML at build time (Bluehost serves files
// only). React components render on the server with no client directive, so the pages ship no
// JavaScript; the one exception is /legacy/, which mounts the old app from a bundled module script.
//
// The site's CSP (deploy/htaccess-*.template) is `script-src 'self'; style-src 'self'`, so nothing
// may be inlined: stylesheets are always emitted as files, and no page uses a `client:*` directive,
// whose <astro-island> bootstrap is an inline script (measured in the W-02 build record).
//
// VITE_BASE ('/' live, '/preview/' preview) and VITE_NOINDEX come from deploy/target.sh; the commit
// marker and robots meta are written by src/layouts/Page.astro from VITE_COMMIT and VITE_NOINDEX.
const port = Number(process.env.PORT || 5290)

// The dev feedback widget is injected under `astro dev` only, so a build never bundles or links it
// (a conditionally rendered component was still bundled, and its CSS linked on every page).
const devWidget: AstroIntegration = {
  name: 'origo-dev-widget',
  hooks: {
    'astro:config:setup': ({ command, injectScript }) => {
      if (command !== 'dev') return
      const entry = fileURLToPath(new URL('./src/site/devWidget.tsx', import.meta.url))
      // No page has a client:* island, so Astro never installs @vitejs/plugin-react's refresh
      // preamble, and every component module then throws "can't detect preamble" (the widget
      // never appeared). Install it here first; the dynamic import keeps it ahead of the widget.
      injectScript(
        'page',
        `import RefreshRuntime from '/@react-refresh'
RefreshRuntime.injectIntoGlobalHook(window)
window.$RefreshReg$ = () => {}
window.$RefreshSig$ = () => (type) => type
window.__vite_plugin_react_preamble_installed__ = true
import(${JSON.stringify(entry)})`,
      )
    },
  },
}

export default defineConfig({
  base: process.env.VITE_BASE || '/',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', assets: 'assets', inlineStylesheets: 'never' },
  server: { port, host: '127.0.0.1' },
  devToolbar: { enabled: false },
  integrations: [react(), devWidget],
  vite: {
    plugins: [feedbackInbox(), contentEditEndpoint()],
    server: { strictPort: true },
    // The legacy app reads VITE_SIGNUP_URL in the browser; Astro exposes only PUBLIC_ by default.
    // None of the VITE_ variables is a secret (sign-up URL, base, noindex flag, commit).
    envPrefix: ['PUBLIC_', 'VITE_'],
    build: { assetsInlineLimit: 0 },
  },
})
