#!/usr/bin/env node
// Origo site W-02 D5, criterion 6: the dev edit-in-place endpoint writes each block to its own
// content file. Copies src/content/ to a temporary folder, starts `astro dev` on port 5292 with
// ORIGO_CONTENT_ROOT pointing at it, reads each node id and field from the RENDERED page (never a
// hardcoded id; a missing stamp fails with "no node stamp"), posts an edit, and asserts by hashes
// that only the expected file changed. Then a stale old value must return 409.
//   node tools/check-edit-in-place.mjs
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { chromium } from 'playwright'
import { assertApp } from './lib/serve.mjs'

const port = Number(process.env.PORT || 5292)
const base = `http://127.0.0.1:${port}`
const tmp = mkdtempSync(join(tmpdir(), 'origo-content-'))
cpSync('src/content', tmp, { recursive: true })

const hashes = () => {
  const out = {}
  const walk = (d) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f)
      if (statSync(p).isDirectory()) walk(p)
      else out[relative(tmp, p)] = createHash('sha256').update(readFileSync(p)).digest('hex')
    }
  }
  walk(tmp)
  return out
}
const changed = (a, b) => Object.keys({ ...a, ...b }).filter((k) => a[k] !== b[k]).sort()

// The astro binary directly, not through npx, which can leave the server in its own process group.
const dev = spawn(process.execPath, ['node_modules/astro/bin/astro.mjs', 'dev', '--port', String(port), '--host', '127.0.0.1'], {
  env: { ...process.env, ORIGO_CONTENT_ROOT: tmp, PORT: String(port) },
  stdio: ['ignore', 'pipe', 'pipe'],
  detached: true,
})
let devLog = ''
dev.stdout.on('data', (d) => (devLog += d))
dev.stderr.on('data', (d) => (devLog += d))

function stopAstroOn(p) {
  let pids = []
  try { pids = execFileSync('lsof', ['-t', `-iTCP:${p}`, '-sTCP:LISTEN'], { encoding: 'utf8' }).split('\n').filter(Boolean) } catch {}
  for (const pid of pids) {
    const cmd = execFileSync('ps', ['-o', 'command=', '-p', pid], { encoding: 'utf8' })
    if (/astro(\.mjs)? dev/.test(cmd)) try { process.kill(Number(pid), 'SIGTERM') } catch {}
  }
}

const failures = []
const browser = await chromium.launch()
try {
  for (let i = 0; ; i++) {
    try { if ((await fetch(`${base}/`)).ok) break } catch {}
    if (i > 120) throw new Error(`dev server did not start on ${port}:\n${devLog.slice(-800)}`)
    await new Promise((r) => setTimeout(r, 500))
  }
  const page = await browser.newPage()
  const post = (body) =>
    fetch(`${base}/__content-edit`, { method: 'POST', body: JSON.stringify(body) }).then((r) => r.status)

  // One case per content file: the selector picks an element by role on the page; the id and
  // field are whatever the page stamped on it.
  const cases = [
    { name: 'hero headline', path: '/', sel: '[data-origo-pilot="hero"] h1', file: 'pages/home.json' },
    { name: 'story heading', path: '/story/', sel: '[data-origo-pilot="story-photo"] h1', file: 'pages/story.json' },
    { name: 'header label', path: '/', sel: '.site-header nav a [data-dfb-node]', file: 'pages/site.json' },
  ]
  let first = null
  for (const c of cases) {
    // The endpoint sends Vite's full-reload after each write, which can abort a navigation that
    // starts at the same moment (net::ERR_ABORTED); retry that one error.
    for (let tries = 0; ; tries++) {
      try { await page.goto(`${base}${c.path}`); break } catch (e) {
        if (tries >= 3 || !/ERR_ABORTED/.test(String(e))) throw e
        await new Promise((r) => setTimeout(r, 500))
      }
    }
    await assertApp(page)
    const el = page.locator(c.sel).first()
    const nodeId = await el.getAttribute('data-dfb-node').catch(() => null)
    const field = await el.getAttribute('data-dfb-field').catch(() => null)
    if (!nodeId || !field) { failures.push(`no node stamp (${c.name})`); continue }
    const oldText = (await el.textContent()).trim()
    const before = hashes()
    const status = await post({ nodeId, field, oldText, newText: `${oldText} (edit test)` })
    const diff = changed(before, hashes())
    const ok = status === 200 && diff.length === 1 && diff[0] === c.file
    console.log(`edit ${c.name}: ${nodeId}.${field} -> status ${status}, changed [${diff.join(', ')}] ${ok ? 'ok' : 'FAIL'}`)
    if (!ok) failures.push(`edit landed wrong (${c.name})`)
    if (!first) first = { nodeId, field, oldText }
  }
  if (first) {
    const before = hashes()
    const status = await post({ ...first, newText: `${first.oldText} (stale)` })
    const diff = changed(before, hashes())
    console.log(`stale edit: status ${status}, changed [${diff.join(', ')}]`)
    if (status !== 409 || diff.length) failures.push('stale edit not refused with 409')
  }
} catch (e) {
  failures.push(String(e.message ?? e))
} finally {
  await browser.close()
  try { process.kill(-dev.pid, 'SIGTERM') } catch {}
  try { dev.kill('SIGTERM') } catch {}
  // `astro dev` re-launches itself as a detached child (seen with --json, parent pid 1), which no
  // kill of the spawned process reaches; stop the astro dev server on this port by its pid.
  stopAstroOn(port)
  rmSync(tmp, { recursive: true, force: true })
}
for (const f of failures) console.log(f)
console.log(failures.length ? 'edit in place: FAIL' : 'edit in place: ok')
process.exit(failures.length ? 1 : 0)
