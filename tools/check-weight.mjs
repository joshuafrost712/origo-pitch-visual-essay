#!/usr/bin/env node
// Origo site W-02 D5, criterion 5: / at 390px transfers under 1,500,000 bytes. Sums every
// response's transferred size (headers and body) from Playwright's network log, after scrolling
// to the bottom so lazy images load too.
//   node tools/check-weight.mjs [path ...]     (run after npm run build; default /)
import { chromium } from 'playwright'
import { assertApp, serveDist } from './lib/serve.mjs'

const LIMIT = 1_500_000
const paths = process.argv.slice(2).filter((a) => a.startsWith('/'))
const srv = await serveDist('dist')
const browser = await chromium.launch()
let over = 0
try {
  for (const path of paths.length ? paths : ['/']) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
    const page = await ctx.newPage()
    const reqs = []
    page.on('requestfinished', (r) => reqs.push(r))
    await page.goto(`${srv.url}${path}`, { waitUntil: 'networkidle' })
    await assertApp(page)
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 50)) } })
    await page.waitForLoadState('networkidle')
    let total = 0
    for (const r of reqs) { const s = await r.sizes(); total += s.responseBodySize + s.responseHeadersSize }
    console.log(`weight ${path} at 390: ${total} bytes over ${reqs.length} requests (limit ${LIMIT})`)
    if (total >= LIMIT) over++
    await ctx.close()
  }
} finally {
  await browser.close()
  await srv.close()
}
process.exit(over ? 1 : 0)
