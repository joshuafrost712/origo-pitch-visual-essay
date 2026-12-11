import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import type { Plugin } from 'vite'
// @ts-expect-error: a plain .mjs module with no type declarations; PAGES is a string array.
import { PAGES } from './tools/copy-scan.mjs'

// Origo site W-02 D1: the two dev-only plugins, moved here from vite.config.ts when the site moved
// onto Astro. astro.config.ts passes them through `vite.plugins`. Both exist only under `astro dev`
// (configureServer never runs in a build).

/** W-02 D1: where an edit to node <id> is written. The content root is ORIGO_CONTENT_ROOT (default
 * src/content), so a test can point the dev server at a temporary copy. W-03 Part B (P4.3): every page
 * in copy-scan's PAGES routes to its own JSON; the old app's other prefixes stay on essay-content.json. */
export function contentFileFor(nodeId: string, root = process.env.ORIGO_CONTENT_ROOT || join(process.cwd(), 'src', 'content')): string {
  for (const prefix of PAGES as readonly string[]) {
    if (nodeId.startsWith(`${prefix}.`)) return join(root, 'pages', `${prefix}.json`)
  }
  return join(root, 'essay-content.json')
}

// Dev-only endpoint backing the in-app feedback tools (src/devfeedback). It
// writes each submitted batch to feedback/incoming/<name>.md in the repo so
// Claude can read it next session. Exists only in `vite dev`, never in a build.
export function feedbackInbox(): Plugin {
  return {
    name: 'essay-feedback-inbox',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.method !== 'POST' || !req.url?.split('?')[0].endsWith('/__feedback')) return next()
        let body = ''
        req.on('data', (c) => (body += c))
        req.on('end', () => {
          try {
            const { filename, markdown } = JSON.parse(body) as { filename?: string; markdown?: string }
            const safe = basename(filename ?? 'feedback.md').replace(/[^\w.\-]/g, '_')
            const name = safe.endsWith('.md') ? safe : `${safe}.md`
            const dir = join(process.cwd(), 'feedback', 'incoming')
            mkdirSync(dir, { recursive: true })
            writeFileSync(join(dir, name), markdown ?? '')
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ path: `feedback/incoming/${name}` }))
          } catch (err) {
            res.statusCode = 400
            res.end(JSON.stringify({ error: String(err) }))
          }
        })
      })
    },
  }
}

// Dev-only endpoint for edit-in-place: applies a structured
// {nodeId, field, oldText, newText} edit to the content file contentFileFor() names.
// The old text must match the file's current value (409 otherwise), so a stale
// page can never clobber a newer edit.
export function contentEditEndpoint(): Plugin {
  const EDITABLE_FIELDS = new Set(['kicker', 'heading', 'text', 'caption', 'label', 'quote', 'note'])
  return {
    name: 'essay-content-edit',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.method !== 'POST' || !req.url?.split('?')[0].endsWith('/__content-edit')) return next()
        let body = ''
        req.on('data', (c) => (body += c))
        req.on('end', () => {
          const reply = (code: number, payload: object) => {
            res.statusCode = code
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify(payload))
          }
          try {
            const { nodeId, field, oldText, newText } = JSON.parse(body) as {
              nodeId?: string
              field?: string
              oldText?: string
              newText?: string
            }
            if (!nodeId || !field || !EDITABLE_FIELDS.has(field) || !newText?.trim()) {
              return reply(400, { error: 'nodeId, an editable field, and non-empty newText are required' })
            }
            const file = contentFileFor(nodeId)
            const content = JSON.parse(readFileSync(file, 'utf8')) as {
              sections: Array<Record<string, unknown>>
            }
            let target: Record<string, unknown> | null = null
            const walk = (n: Record<string, unknown>) => {
              if (n.id === nodeId) target = n
              for (const child of (n.children as Array<Record<string, unknown>> | undefined) ?? []) walk(child)
            }
            for (const s of content.sections) walk(s)
            if (!target) return reply(404, { error: `node ${nodeId} not found` })
            const current = (target as Record<string, unknown>)[field]
            if ((current ?? '') !== (oldText ?? '')) {
              return reply(409, { error: 'text changed since the page loaded — reload and retry' })
            }
            ;(target as Record<string, unknown>)[field] = newText.trim()
            writeFileSync(file, JSON.stringify(content, null, 2) + '\n')
            reply(200, { ok: true })
            // Pages read their content file at render time, which Vite does not watch, so reload.
            server.ws.send({ type: 'full-reload' })
          } catch (err) {
            reply(400, { error: String(err) })
          }
        })
      })
    },
  }
}
