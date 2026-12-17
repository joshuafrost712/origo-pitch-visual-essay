#!/usr/bin/env node
// Feedback plan 2026-12-15b, item 2: no text sits on other text. Joshua found the home page's proof
// card covering "Joshua Frost leads the work" (comment 2); nothing checked for it.
//   node tools/check-overlap.mjs [--dist <dir>] [route ...]
// Serves the built site (default dist/), loads every page at 1360 by 900 and 390 by 844, and collects
// the line boxes of every visible text node. Two failures:
//   - text on text: two line boxes share more than 4 px both ways. Pairs are ignored when their
//     nearest block containers are the same element or one contains the other (one flow cannot
//     cover itself);
//   - covered text: at a line box's centre and both ends, the topmost element (elementsFromPoint,
//     with the page scrolled so the point is on screen) is not the text's own element, its
//     descendant or ancestor. This is how the home proof card covered the person line: the card's
//     white box, not its words, lay on it.
// Each failure prints  overlap: <route> <width> "<text a>" / "<text b>"  or
//   covered: <route> <width> "<text>" under <element>
// and the check exits 1.
//
// Exclusions, each with its reason (matched with closest(), so their descendants are excluded too):
//   #dfb-root, [data-dfb]   the dev feedback widget: dev server only, floats over the page by design
//   .site-header           the sticky header: covers content only while scrolled past it
// Moving text (MOVING, plan 2026-12-17): the /story/ chapter rail is sticky, so its own text boxes,
// measured at the top of the page, are stale once the check scrolls. Its text is left out of the boxes,
// but the rail still counts as a cover: rail on top of page text is a hit. tools/check-enhance.mjs
// checks the rail against the text column at every chapter.
//   .w-panel               study drawers on /research/<slug>/: open over the page by design
//   [aria-hidden] svg text  is not checked at all: only HTML text nodes are read
// Study report routes are checked too: their drawers are excluded, their text is not.
import { chromium } from 'playwright'
import { assertApp, serveDist, builtRoutes } from './lib/serve.mjs'

const args = process.argv.slice(2)
const di = args.indexOf('--dist')
const dist = di >= 0 ? args.splice(di, 2)[1] : 'dist'
const routes = args.length ? args : builtRoutes(dist).filter((r) => !r.startsWith('/legacy/') && !r.startsWith('/about/'))
const EXCLUDE = '#dfb-root, [data-dfb], .site-header, .w-panel'
const MOVING = 'nav[data-rail]'
const srv = await serveDist(dist, 5500 + Math.floor(Math.random() * 300), { base: 'auto' })
const browser = await chromium.launch()
let bad = 0
try {
  for (const r of routes) {
    for (const [w, h] of [[1360, 900], [390, 844]]) {
      const page = await browser.newPage({ viewport: { width: w, height: h } })
      await page.goto(`${srv.url}${r}`, { waitUntil: 'networkidle' })
      await assertApp(page)
      await page.evaluate(() => document.fonts.ready)
      const hits = await page.evaluate(([EXCLUDE, MOVING]) => {
        const isBlock = (el) => !/^inline/.test(getComputedStyle(el).display)
        const blockOf = (el) => { while (el && el !== document.body && !isBlock(el)) el = el.parentElement; return el }
        const boxes = []
        const walk = document.createTreeWalker(document.querySelector('main') || document.body, NodeFilter.SHOW_TEXT)
        for (let t = walk.nextNode(); t; t = walk.nextNode()) {
          const el = t.parentElement
          if (!el || !t.textContent.trim() || el.closest(EXCLUDE) || el.closest(MOVING) || el.closest('svg')) continue
          if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue
          const range = document.createRange()
          range.selectNodeContents(t)
          for (const b of range.getClientRects()) {
            if (b.width <= 1 || b.height <= 1) continue // visually hidden text
            boxes.push({ b: { x: b.left, y: b.top + scrollY, r: b.right, btm: b.bottom + scrollY }, el, block: blockOf(el), text: t.textContent.trim().slice(0, 50) })
          }
        }
        const out = []
        for (let i = 0; i < boxes.length; i++) {
          for (let j = i + 1; j < boxes.length; j++) {
            const A = boxes[i], B = boxes[j]
            if (A.block === B.block || A.block.contains(B.block) || B.block.contains(A.block)) continue
            const ow = Math.min(A.b.r, B.b.r) - Math.max(A.b.x, B.b.x)
            const oh = Math.min(A.b.btm, B.b.btm) - Math.max(A.b.y, B.b.y)
            if (ow > 4 && oh > 4) out.push(`"${A.text}" / "${B.text}"`)
          }
        }
        // Covered text: scroll a screen at a time and ask what is on top at each line box.
        const vh = innerHeight
        for (let top = 0; top < document.documentElement.scrollHeight; top += vh - 100) {
          scrollTo(0, top)
          for (const A of boxes) {
            const cy = (A.b.y + A.b.btm) / 2 - scrollY
            if (cy < 60 || cy > vh - 20) continue // under the sticky header, or off screen
            for (const cx of [(A.b.x + A.b.r) / 2, A.b.x + 3, A.b.r - 3]) {
              const topEl = document.elementFromPoint(cx, cy)
              if (!topEl || topEl.closest(EXCLUDE)) continue
              const el = A.el
              if (topEl === el || el.contains(topEl) || topEl.contains(el)) continue
              const name = `${topEl.tagName.toLowerCase()}${topEl.className && typeof topEl.className === 'string' ? '.' + topEl.className.split(' ')[0] : ''}`
              out.push(`covered "${A.text}" under ${name}`)
              break
            }
          }
        }
        scrollTo(0, 0)
        return [...new Set(out)]
      }, [EXCLUDE, MOVING])
      for (const x of hits) { console.log(x.startsWith('covered ') ? `covered: ${r} ${w} ${x.slice(8)}` : `overlap: ${r} ${w} ${x}`); bad++ }
      await page.close()
    }
  }
} finally {
  await browser.close()
  await srv.close()
}
console.log(bad ? `overlap check: ${bad} overlap(s)` : `overlap check: ok (${routes.length} routes, 2 widths)`)
process.exit(bad ? 1 : 0)
