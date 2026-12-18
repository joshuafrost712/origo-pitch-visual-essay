#!/usr/bin/env node
// Origo site W-10 D7: the /witness/ redirects, tested as Apache reads the two .htaccess templates.
//   APACHE_RT=/Users/<you>/.cache/origo-site-apache node tools/check-redirects.mjs
// Inside the shared Apache lock (.githooks/lib/apache-lock.sh): when no live holder has exported
// ORIGO_APACHE_LOCK_PID, this script re-runs itself under that lock, starts tests/apache-local.sh
// fresh (it builds both targets from this checkout), and the lock's trap stops Apache afterwards.
// Inside a holder's lock (the pre-push hook) it reuses a running Apache, or starts one.
// Preview requests send the local test:test credentials (Basic auth runs before rewrite).
// Prints "redirects: <n> of <n>", or "FAIL redirect missing: <path>" for each rule that does not hold.
import { execFileSync, spawnSync } from 'node:child_process'
import { request } from 'node:https'
import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'

const ME = fileURLToPath(import.meta.url)
const rt = process.env.APACHE_RT || ''
if (!rt.startsWith('/')) { console.log(`FAIL APACHE_RT must be an absolute path (got '${rt}')`); process.exit(1) }
const lockPid = Number(process.env.ORIGO_APACHE_LOCK_PID || 0)
const alive = (pid) => { try { process.kill(pid, 0); return true } catch { return false } }

// Inside a live lock only when the lock's own pid file names that holder (as the helper requires).
const lockOwned = () => { try { return Number(readFileSync(`${rt}.lock/pid`, 'utf8').trim()) === lockPid } catch { return false } }
if (!lockPid || !alive(lockPid) || !lockOwned()) {
  // Outermost caller: take the lock through the one helper, start Apache fresh, run the checks.
  const r = spawnSync('bash', ['-c', 'source .githooks/lib/apache-lock.sh && apache_lock_take && ORIGO_APACHE_FRESH=1 node "$0"', ME],
    { stdio: 'inherit', env: { ...process.env, ORIGO_APACHE_LOCK_PID: '' } })
  process.exit(r.status ?? 1)
}

const BASE = 'https://127.0.0.1:18443'
function get(path, auth) {
  return new Promise((resolve) => {
    const req = request(`${BASE}${path}`, { method: 'GET', rejectUnauthorized: false, headers: auth ? { Authorization: `Basic ${Buffer.from(auth).toString('base64')}` } : {} }, (res) => {
      res.resume()
      resolve({ status: res.statusCode, location: res.headers.location || '' })
    })
    req.on('error', () => resolve({ status: 0, location: '' }))
    req.end()
  })
}
const up = async () => (await get('/')).status === 200
if (process.env.ORIGO_APACHE_FRESH === '1' || !(await up())) {
  execFileSync('bash', ['tests/apache-local.sh', 'start'], { stdio: ['ignore', 'ignore', 'inherit'], env: process.env })
}
if (!(await up())) { console.log('FAIL apache not serving on 127.0.0.1:18443'); process.exit(1) }

const AUTH = 'test:test'
const cases = [
  // [path, auth, expected Location pathname or null for "no redirect"]
  ['/witness/', null, '/research/martyreo/'],
  ['/witness/index.html', null, '/research/martyreo/index.html'],
  ['/witness', null, '/research/martyreo/'],
  ['/witnessX/', null, null],
  ['/preview/witness/', AUTH, '/preview/research/martyreo/'],
  ['/preview/witness/index.html', AUTH, '/preview/research/martyreo/index.html'],
  ['/preview/witness', AUTH, '/preview/research/martyreo/'],
  ['/preview/witnessX/', AUTH, null],
  // W-03 Part A (feedback round 2026-12-10, D2): About folded into Story.
  ['/about/', null, '/story/'],
  ['/about/index.html', null, '/story/'],
  ['/about', null, '/story/'],
  ['/aboutX/', null, null],
  ['/preview/about/', AUTH, '/preview/story/'],
  ['/preview/about/index.html', AUTH, '/preview/story/'],
  ['/preview/about', AUTH, '/preview/story/'],
  // Voices renamed Endorsements (feedback 2026-12-18).
  ['/voices/', null, '/endorsements/'],
  ['/voices/index.html', null, '/endorsements/'],
  ['/voices', null, '/endorsements/'],
  ['/voicesX/', null, null],
  ['/preview/voices/', AUTH, '/preview/endorsements/'],
  ['/preview/voices', AUTH, '/preview/endorsements/'],
]
let ok = 0
for (const [path, auth, want] of cases) {
  const r = await get(path, auth)
  const loc = r.location ? new URL(r.location, BASE).pathname : ''
  const pass = want === null ? r.status !== 301 && r.status !== 302 : r.status === 301 && loc === want
  if (pass) { ok++; console.log(`${path} -> ${r.status}${loc ? ` ${loc}` : ''}`) }
  else if (want === null) console.log(`FAIL redirect where none belongs: ${path} -> ${r.status} ${loc}`)
  else console.log(`FAIL redirect missing: ${path} (got ${r.status}${loc ? ` ${loc}` : ''}, want 301 ${want})`)
}
// The new address itself serves the page on both targets.
for (const [path, auth] of [['/research/martyreo/', null], ['/preview/research/martyreo/', AUTH]]) {
  const r = await get(path, auth)
  if (r.status === 200) { ok++; console.log(`${path} -> 200`) } else console.log(`FAIL redirect target not served: ${path} -> ${r.status}`)
}
const n = cases.length + 2
console.log(`redirects: ${ok} of ${n}`)
process.exit(ok === n ? 0 : 1)
