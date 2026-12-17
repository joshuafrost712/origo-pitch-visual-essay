#!/usr/bin/env node
// Plan 2026-12-17 (items B and C2): the two progressively enhanced sections, checked in a built dist/.
//   node tools/check-enhance.mjs [--no-build]     (never builds; run after npm run build)
// /church/ "Who it serves" tabs:
//   1360, JS on:  a tablist of 5 tabs; clicking each shows exactly one panel (the one it controls), with
//                 aria-selected on that tab only; ArrowRight moves focus and selection to the next tab.
//   390, JS on:   no visible tablist; all five persona paragraphs visible (stacked, as without tabs).
//   1360, JS off: all five persona paragraphs visible.
// /story/ chapter rail:
//   1200/1360/1920, JS on: a nav[data-rail] with one link per story h2; scrolling each h2 to the top
//                 makes its link aria-current="location"; the rail's box never meets the text column.
//   390, JS on:   (below 1200 the rail is a bar) the rail toggle is visible, the list hidden; clicking it shows the links (aria-expanded).
//   1360, JS off: every chapter link present and visible.
//   390 and 1000, JS off: the rail is a plain list that scrolls away (not pinned over the text).
// Prints one line per failure and ends "enhance: ok" or "enhance: <n> failures" (exit 1).
import { chromium } from 'playwright'
import { serveDist } from './lib/serve.mjs'

const PEOPLE = ['translators', 'teams', 'pastors', 'listeners', 'scholars']
const fails = []
const fail = (m) => { fails.push(m); console.log('FAIL ' + m) }
const srv = await serveDist('dist', 5897, { base: 'auto' })
const b = await chromium.launch()

async function page(route, width, js = true) {
  const ctx = await b.newContext({ viewport: { width, height: 900 }, javaScriptEnabled: js })
  const p = await ctx.newPage()
  await p.goto(srv.url + route, { waitUntil: 'load' })
  await p.evaluate(() => document.fonts.ready)
  return { p, close: () => ctx.close() }
}
const visible = (p, sel) => p.evaluate((sel) => [...document.querySelectorAll(sel)].map((e) => {
  const r = e.getBoundingClientRect(); const s = getComputedStyle(e)
  return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && !e.closest('[hidden]')
}), sel)
const personaSel = (k) => `[data-dfb-node="church.people.${k}"]`

try {
  // ---- tabs
  {
    const { p, close } = await page('/church/', 1360)
    const tabs = p.locator('[role="tablist"] [role="tab"]')
    const n = await tabs.count()
    if (n !== 5) fail(`tabs: 1360 expected 5 tabs, found ${n}`)
    for (let i = 0; i < n; i++) {
      await tabs.nth(i).click()
      const st = await p.evaluate(() => {
        const tabs = [...document.querySelectorAll('[role="tablist"] [role="tab"]')]
        const panels = [...document.querySelectorAll('[role="tabpanel"]')]
        const shown = panels.filter((e) => !e.hidden && e.getBoundingClientRect().height > 0)
        return { sel: tabs.map((t) => t.getAttribute('aria-selected')), shown: shown.map((e) => e.id), controls: tabs.map((t) => t.getAttribute('aria-controls')) }
      })
      if (st.shown.length !== 1) fail(`tabs: after tab ${i + 1}, ${st.shown.length} panels visible`)
      else if (st.shown[0] !== st.controls[i]) fail(`tabs: tab ${i + 1} shows ${st.shown[0]}, not ${st.controls[i]}`)
      if (st.sel.filter((s) => s === 'true').length !== 1 || st.sel[i] !== 'true') fail(`tabs: aria-selected wrong after tab ${i + 1}: ${st.sel}`)
      const text = await visible(p, personaSel(PEOPLE[i]))
      if (!text[0]) fail(`tabs: tab ${i + 1} panel text ${PEOPLE[i]} not visible`)
    }
    if (n) {
      await tabs.nth(0).click(); await tabs.nth(0).focus(); await p.keyboard.press('ArrowRight')
      const k = await p.evaluate(() => ({ f: document.activeElement?.getAttribute('aria-controls'), s: document.querySelector('[role="tab"][aria-selected="true"]')?.getAttribute('aria-controls'), t: [...document.querySelectorAll('[role="tab"]')].map((t) => t.tabIndex) }))
      const second = await tabs.nth(1).getAttribute('aria-controls')
      if (k.f !== second || k.s !== second) fail('tabs: ArrowRight did not move focus and selection to tab 2')
      if (k.t.filter((x) => x === 0).length !== 1) fail(`tabs: expected one tab stop, tabIndex ${k.t}`)
    }
    await close()
  }
  for (const [w, js] of [[390, true], [1360, false]]) {
    const { p, close } = await page('/church/', w, js)
    const tl = await visible(p, '[role="tablist"], .persona-tabs-bar')
    if (tl.some(Boolean)) fail(`tabs: ${w}${js ? '' : ' no-JS'} shows a tab bar`)
    for (const k of PEOPLE) if (!(await visible(p, personaSel(k)))[0]) fail(`tabs: ${w}${js ? '' : ' no-JS'} persona ${k} not visible`)
    await close()
  }

  // ---- rail
  for (const w of [1200, 1360, 1920]) {
    const { p, close } = await page('/story/', w)
    const hs = await p.evaluate(() => [...document.querySelectorAll('.story-body h2')].map((h) => h.id))
    const links = await p.evaluate(() => [...document.querySelectorAll('nav[data-rail] a[href^="#"]')].map((a) => a.getAttribute('href').slice(1)))
    if (!hs.length || links.length !== hs.length) fail(`rail: ${w} ${links.length} links for ${hs.length} chapters`)
    if (!(await visible(p, 'nav[data-rail] .rail-list')).some(Boolean)) fail(`rail: ${w} rail list not visible`)
    for (const id of hs) {
      if (!id) { fail(`rail: ${w} a chapter heading has no id`); continue }
      await p.evaluate((id) => { const h = document.getElementById(id); scrollTo(0, h.getBoundingClientRect().top + scrollY - 100) }, id)
      await p.waitForTimeout(250)
      const cur = await p.evaluate(() => document.querySelector('nav[data-rail] a[aria-current="location"]')?.getAttribute('href'))
      if (cur !== '#' + id) fail(`rail: ${w} at #${id} current is ${cur}`)
      const hit = await p.evaluate(() => {
        const rail = document.querySelector('nav[data-rail] .rail-list')?.getBoundingClientRect()
        if (!rail || !rail.width) return null
        return [...document.querySelectorAll('.story-prose > p, .story-prose > h2, .story-prose > .fig-slot')].some((e) => {
          const r = e.getBoundingClientRect(); return r.bottom > rail.top && r.top < rail.bottom && r.right > rail.left && r.left < rail.right
        })
      })
      if (hit) fail(`rail: ${w} rail overlaps the text column at #${id}`)
    }
    await close()
  }
  {
    const { p, close } = await page('/story/', 390)
    const tog = p.locator('nav[data-rail] .rail-toggle')
    if (!(await tog.count()) || !(await tog.isVisible())) fail('rail: 390 toggle not visible')
    else {
      if ((await visible(p, 'nav[data-rail] .rail-list a')).some(Boolean)) fail('rail: 390 list visible before the toggle')
      await tog.click()
      if (await tog.getAttribute('aria-expanded') !== 'true') fail('rail: 390 toggle not aria-expanded after click')
      if (!(await visible(p, 'nav[data-rail] .rail-list a')).every(Boolean)) fail('rail: 390 links hidden after the toggle')
    }
    await close()
  }
  {
    const { p, close } = await page('/story/', 1360, false)
    const hs = await p.evaluate(() => document.querySelectorAll('.story-body h2').length)
    const v = await visible(p, 'nav[data-rail] a[href^="#"]')
    if (!v.length || v.length !== hs || !v.every(Boolean)) fail(`rail: no-JS ${v.filter(Boolean).length} of ${hs} chapter links visible`)
    await close()
  }
  for (const w of [390, 1000]) {
    const { p, close } = await page('/story/', w, false)
    const top = await p.evaluate(() => { const h = document.getElementById('ch-zambia'); scrollTo(0, h.getBoundingClientRect().top + scrollY - 100); return document.querySelector('nav[data-rail]').getBoundingClientRect().bottom })
    if (top > 0) fail(`rail: ${w} no-JS rail still on screen in a later chapter (bottom ${Math.round(top)})`)
    await close()
  }
} finally {
  await b.close(); await srv.close()
}
console.log(fails.length ? `enhance: ${fails.length} failures` : 'enhance: ok')
process.exit(fails.length ? 1 : 0)
