#!/usr/bin/env node
// Origo site W-02 D5: the pilot's screenshots, and the side-by-side with global.sil.org.
//   node tools/shots.mjs [--compare sil]
// Serves dist/ on port 5292, writes feedback/w-02-shots/<page>-<width>-{fold,full}.png for / and
// /story/ at 1360 and 390, and with --compare sil composes each fold beside the matching D0 shot
// (feedback/w-02-shots/sil/sil-<width>-fold.png) into compare-<page>-<width>.png. The session
// opens every shot; a passing audit is not a usable layout.
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { assertApp, serveDist } from './lib/serve.mjs'

const out = 'feedback/w-02-shots'
mkdirSync(out, { recursive: true })
const compare = process.argv.includes('--compare')
const PAGES = [['home', '/'], ['story', '/story/']]
const SIZES = [[1360, 900], [390, 844]]
const srv = await serveDist('dist')
const browser = await chromium.launch()
try {
  for (const [name, path] of PAGES) {
    for (const [w, h] of SIZES) {
      const page = await browser.newPage({ viewport: { width: w, height: h } })
      await page.goto(`${srv.url}${path}`, { waitUntil: 'networkidle' })
      await assertApp(page)
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: `${out}/${name}-${w}-fold.png` })
      await page.screenshot({ path: `${out}/${name}-${w}-full.png`, fullPage: true })
      console.log(`shot: ${out}/${name}-${w}-{fold,full}.png`)
      const sil = `${out}/sil/sil-${w}-fold.png`
      if (compare && existsSync(sil)) {
        const b64 = (f) => `data:image/png;base64,${readFileSync(f).toString('base64')}`
        const gap = 24
        const cmp = await browser.newPage({ viewport: { width: w * 2 + gap, height: h + 40 } })
        await cmp.setContent(`<body style="margin:0;background:#888;font:14px sans-serif;color:#fff">
          <div style="display:flex;gap:${gap}px">
          <div><div style="height:40px;line-height:40px;padding-left:8px">Origo pilot ${path} at ${w}</div><img src="${b64(`${out}/${name}-${w}-fold.png`)}" width="${w}" height="${h}"></div>
          <div><div style="height:40px;line-height:40px;padding-left:8px">global.sil.org at ${w} (D0)</div><img src="${b64(sil)}" width="${w}" height="${h}"></div>
          </div></body>`)
        await cmp.screenshot({ path: `${out}/compare-${name}-${w}.png` })
        await cmp.close()
        console.log(`compare: ${out}/compare-${name}-${w}.png`)
      }
      await page.close()
    }
  }
} finally {
  await browser.close()
  await srv.close()
}
