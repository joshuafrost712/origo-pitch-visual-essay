#!/usr/bin/env node
// Origo site W-02 D5, criteria 4 and 10: the generated-look tells, the avoid list, the sibling
// traits, phone navigation (check 10) and the hero inside screen one (check 11).
//   node tools/check-tells.mjs [--no-build] [--only 10]
// W-03 Part B (P4.4): --only 10 runs check 10 (phone navigation, with its keyboard pass) alone, on every
// built route, and keeps the route-set cross-check; the deploy's Site checks step uses it. dist/ is
// served under the base its HTML was built for ("/" or "/preview/"), and links are matched under it.
// Builds (unless --no-build), serves dist/ on port 5292, asserts the app meta, and drives Playwright
// at 1360 and 390 over the tell pages (/ and /story/; never /legacy/), and at 390, 768 and 1360 with
// JavaScript on and off over every built route for the navigation check. Reads computed styles of
// elements and of their ::before and ::after, and SVG attributes. A failing line starts "FAIL ".
// W-03 and W-06 pass more pages through TELL_PAGES; the scripts take a page list, not a fixed '/'.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { assertApp, builtBase, builtRoutes, serveDist } from './lib/serve.mjs'

const TELL_PAGES = (process.env.TELL_PAGES || '/,/story/').split(',')
const WIDTHS = [[1360, 900], [390, 844]]
const NAV_SIZES = [[390, 844], [768, 1024], [1360, 900]]
const failures = []
const onlyAt = process.argv.indexOf('--only')
const ONLY = onlyAt >= 0 ? Number(process.argv[onlyAt + 1]) : null
if (ONLY !== null && ONLY !== 10) { console.log(`--only supports 10, not ${process.argv[onlyAt + 1]}`); process.exit(2) }
const fail = (line) => { failures.push(line); console.log(`FAIL ${line}`) }

if (!process.argv.includes('--no-build')) execFileSync('npx', ['astro', 'build', '--silent'], { stdio: 'ignore' })

// The expected route set is the built routes (never site.json, which also builds the menu),
// cross-checked against check-dist.mjs's page count less one (/legacy/).
const allRoutes = builtRoutes('dist').filter((r) => r !== '/legacy/')
// W-07: a route whose page root carries data-nav="secondary" (the witness page) is not in the header
// menu. It leaves the header set, and instead must be linked from at least one header route.
const BASE = builtBase('dist')
const at = (r) => `${BASE}${r.slice(1)}` // a site-root route under the build's base
const TARGET = BASE === '/preview/' ? 'preview' : 'live'
const pageHtml = (r) => readFileSync(join('dist', r, 'index.html'), 'utf8')
const secondary = allRoutes.filter((r) => /data-nav="secondary"/.test(pageHtml(r)))
const routes = allRoutes.filter((r) => !secondary.includes(r))
let distCount = null
try {
  execFileSync('node', ['tools/check-dist.mjs', 'dist', '--target', TARGET, '--local'], { encoding: 'utf8' })
} catch (e) {
  distCount = Number((/pages checked: (\d+)/.exec(String(e.stdout)) || [])[1])
}
if (distCount === null) {
  // check-dist exits 0 only with a .htaccess present; either way it prints the count.
  const out = execFileSync('node', ['tools/check-dist.mjs', 'dist', '--target', TARGET, '--local'], { encoding: 'utf8' })
  distCount = Number((/pages checked: (\d+)/.exec(out) || [])[1])
}
console.log(`routes built: ${allRoutes.length} (${allRoutes.join(' ')}); check-dist pages: ${distCount}`)
if (!(distCount - 1 === allRoutes.length)) fail(`route set mismatch (${allRoutes.length} routes, check-dist ${distCount} pages)`)
for (const r of secondary) {
  const from = routes.filter((h) => new RegExp(`<a\\b[^>]*href="${at(r)}"`).test(pageHtml(h)))
  if (from.length) console.log(`nav secondary: ${r} linked from ${from.join(' ')}`)
  else fail(`nav secondary unreachable: ${r}`)
}

// ---------- the in-page audit (runs in the browser) ----------
function audit({ path, vw }) {
  // Any CSS colour, in any notation Chromium serialises (rgb, oklch, lab, color(), hsl, hwb...),
  // normalised to sRGB by painting it onto a 1x1 canvas and reading the pixel back. rgb() is read
  // directly (exact); every other form goes through the canvas. Unparseable input gives null.
  const COLOUR = /(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*(?:\([^()]*\)[^()]*)*\)|\btransparent\b/g
  const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })
  const cache = new Map()
  const rgba = (s) => {
    const str = (s || '').trim()
    if (!str || str === 'none') return null
    if (cache.has(str)) return cache.get(str)
    let out = null
    const m = /^rgba?\(([^)]+)\)$/.exec(str)
    if (m) {
      const [r, g, b, a = '1'] = m[1].split(/[ ,/]+/).filter(Boolean)
      out = { r: +r, g: +g, b: +b, a: a.endsWith('%') ? parseFloat(a) / 100 : +a }
    } else {
      const first = str.match(COLOUR)?.[0]
      if (first) {
        ctx.fillStyle = '#010203'
        ctx.fillStyle = first
        if (ctx.fillStyle !== '#010203' || first === '#010203') {
          ctx.clearRect(0, 0, 1, 1)
          ctx.fillRect(0, 0, 1, 1)
          const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
          out = { r, g, b, a: a / 255 }
        }
      }
    }
    cache.set(str, out)
    return out
  }
  // Every colour in a compound value (a box-shadow list, a gradient).
  const coloursIn = (s) => (s && s !== 'none' ? (s.match(COLOUR) || []).map(rgba).filter(Boolean) : [])
  const hsl = (c) => {
    const r = c.r / 255, g = c.g / 255, b = c.b / 255
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2
    let h = 0, s = 0
    if (max !== min) {
      const d = max - min
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
      h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
      h *= 60
    }
    return { h, s: s * 100, l: l * 100 }
  }
  const hueDist = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b))
  // Orange: #c24e00 (hue 24), #ff6b00 (hue 25), or within 15 degrees of them with saturation > 30%.
  const isOrange = (c) => c && c.a > 0 && (() => { const x = hsl(c); return x.s > 30 && hueDist(x.h, 24.5) <= 15 })()
  const isBlue = (c) => c && c.a > 0 && (() => { const x = hsl(c); return x.s > 40 && x.h >= 190 && x.h <= 230 })()
  const isWhite = (c) => c && c.a > 0.9 && c.r > 245 && c.g > 245 && c.b > 245
  const filled = (c) => c && c.a > 0
  const els = [...document.querySelectorAll('body *')].filter((e) => !e.closest('#dev-feedback-root'))
  const painted = []
  for (const el of els) {
    painted.push({ el, cs: getComputedStyle(el), pseudo: null })
    for (const p of ['::before', '::after']) {
      const cs = getComputedStyle(el, p)
      if (cs.content && cs.content !== 'none' && cs.content !== 'normal') painted.push({ el, cs, pseudo: p })
    }
  }
  const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 }
  const ownText = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim()
  const counts = {}
  const notes = {}
  const add = (k, why) => { counts[k] = (counts[k] || 0) + 1; (notes[k] ||= []).push(why) }
  const desc = (el, p) => `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''}${p || ''}`

  // Tell 1: no sticky or fixed header with a dark background; no scroll-progress element.
  for (const { el, cs, pseudo } of painted) {
    if ((cs.position === 'sticky' || cs.position === 'fixed') && filled(rgba(cs.backgroundColor)) && hsl(rgba(cs.backgroundColor)).l < 50) add(1, desc(el, pseudo))
    if (!pseudo && (el.getAttribute('role') === 'progressbar' || /progress/i.test(`${el.id} ${el.className}`)) && (cs.position === 'fixed' || cs.position === 'sticky')) add(1, desc(el))
  }
  // Tell 2: no uppercase or small-caps orange label directly before a heading; at most four Caveat labels.
  // The nearest visible text before the heading in document order (a backward walk over text
  // nodes, bounded by the heading's section), so neither a wrapped label nor a wrapped heading hides it.
  // The walk is bounded by the page's main (not the section), so a label just outside the heading's
  // section is seen; a candidate outside the section counts only when it ends within 80px above the
  // heading (directly before it on screen). Text a reader cannot see (2px or less, clipped,
  // invisible) is skipped, and a pseudo-element's text counts as text: the heading's own ::before
  // first, then any element's ::after / ::before met on the way back.
  const pseudoText = (el, p) => {
    const c = getComputedStyle(el, p).content
    if (!c || c === 'none' || c === 'normal') return null
    const m = /^["']([\s\S]*)["']$/.exec(c)
    return m && /\p{L}/u.test(m[1]) ? m[1] : null
  }
  const seen = (el) => {
    const r = el.getBoundingClientRect()
    const cs = getComputedStyle(el)
    if (r.width <= 2 || r.height <= 2) return false
    // Off the page to the left or above (the classic off-screen hiding).
    if (r.right <= 0 || r.bottom <= 0 + -scrollY) return false
    if (cs.visibility === 'hidden') return false
    // Fully transparent text, or any ancestor at opacity 0 (opacity is not inherited).
    if ((rgba(cs.color)?.a ?? 1) === 0) return false
    for (let a = el; a && a !== document.documentElement; a = a.parentElement) if (parseFloat(getComputedStyle(a).opacity) === 0) return false
    if (cs.clip && cs.clip !== 'auto') return false
    if (/inset\(\s*50%|circle\(\s*0|ellipse\(\s*0/.test(cs.clipPath || '')) return false
    return true
  }
  const textBefore = (h) => {
    const own = pseudoText(h, '::before')
    if (own) return { el: h, cs: getComputedStyle(h, '::before'), text: own }
    const root = h.closest('main') || document.body
    const section = h.closest('section')
    const top = h.getBoundingClientRect().top
    const near = (el) => (section && section.contains(el)) || (() => { const r = el.getBoundingClientRect(); return r.bottom <= top + 4 && top - r.bottom <= 80 })()
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
    walker.currentNode = h
    for (let n = walker.previousNode(); n; n = walker.previousNode()) {
      if (h.contains(n) || n.contains(h)) continue
      let hit = null
      if (n.nodeType === 1) {
        for (const p of ['::after', '::before']) {
          const t = pseudoText(n, p)
          if (t && seen(n)) { hit = { el: n, cs: getComputedStyle(n, p), text: t }; break }
        }
      } else if (n.textContent.trim()) {
        const el = n.parentElement
        if (el && seen(el)) hit = { el, cs: getComputedStyle(el), text: n.textContent }
      }
      if (hit) return near(hit.el) ? hit : null
    }
    return null
  }
  // Uppercase by style, or typed in capitals (at least three letters, all upper case).
  const looksUpper = (text, cs) => {
    if (cs.textTransform === 'uppercase' || /small-caps/.test(cs.fontVariant + cs.fontVariantCaps)) return true
    const letters = (text.match(/\p{L}/gu) || []).join('')
    return letters.length >= 3 && letters === letters.toUpperCase() && letters !== letters.toLowerCase()
  }
  for (const h of document.querySelectorAll('h1,h2,h3,h4,h5,h6')) {
    const prev = textBefore(h)
    if (!prev) continue
    if (looksUpper(prev.text, prev.cs) && isOrange(rgba(prev.cs.color))) add(2, `orange label before ${h.tagName}`)
  }
  const caveat = els.filter((e) => /caveat/i.test(getComputedStyle(e).fontFamily.split(',')[0]) && ownText(e) && visible(e)).length
  if (caveat > 4) add(2, `${caveat} Caveat labels`)
  // Tell 3: the page's h1, measured on its text's line boxes, against its container's content box;
  // and no darkening of the hero image (no filter, no overlay with a background colour or gradient).
  const h1 = document.querySelector('[data-origo-pilot] h1') || document.querySelector('h1')
  let heroGeom = null
  if (h1) {
    const range = document.createRange()
    range.selectNodeContents(h1)
    const rects = [...range.getClientRects()].filter((r) => r.width > 1)
    const lines = []
    for (const r of rects) {
      const line = lines.find((l) => Math.abs(l.top - r.top) < r.height / 2)
      if (line) { line.left = Math.min(line.left, r.left); line.right = Math.max(line.right, r.right) } else lines.push({ top: r.top, left: r.left, right: r.right })
    }
    const box = h1.parentElement.getBoundingClientRect()
    const pcs = getComputedStyle(h1.parentElement)
    const cl = box.left + parseFloat(pcs.paddingLeft) + parseFloat(pcs.borderLeftWidth)
    const cr = box.right - parseFloat(pcs.paddingRight) - parseFloat(pcs.borderRightWidth)
    const widest = lines.reduce((a, l) => (l.right - l.left > a.right - a.left ? l : a), lines[0])
    const offEdge = lines.filter((l) => Math.abs(l.left - cl) > 4)
    if (offEdge.length) add(3, `${offEdge.length} of ${lines.length} heading lines not at the container's left edge (${offEdge.map((l) => Math.round(l.left - cl)).join(',')}px)`)
    if (widest && !((widest.left + widest.right) / 2 < (cl + cr) / 2)) add(3, 'widest heading line not left of the container centre')
    heroGeom = { lines: lines.length, containerLeft: Math.round(cl) }
  }
  const heroImg = document.querySelector('[data-origo-pilot="hero"] img') || document.querySelector('main img')
  if (heroImg) {
    for (let a = heroImg; a && a !== document.body; a = a.parentElement) {
      const cs = getComputedStyle(a)
      if (cs.filter && cs.filter !== 'none') add(3, `filter on ${desc(a)}`)
      if (parseFloat(cs.opacity) < 1) add(3, `opacity ${cs.opacity} on ${desc(a)}`)
      if (cs.mixBlendMode && cs.mixBlendMode !== 'normal') add(3, `mix-blend-mode on ${desc(a)}`)
      if ((cs.maskImage && cs.maskImage !== 'none') || (cs.webkitMaskImage && cs.webkitMaskImage !== 'none')) add(3, `mask on ${desc(a)}`)
    }
    const ir = heroImg.getBoundingClientRect()
    const area = ir.width * ir.height
    const ancestors = new Set()
    for (let a = heroImg.parentElement; a; a = a.parentElement) ancestors.add(a)
    const section = heroImg.closest('section') || document.body
    // Does this computed style paint a fill over its box (or beyond it)?
    const paintsFill = (cs) => {
      const bg = rgba(cs.backgroundColor)
      const grad = /gradient/.test(cs.backgroundImage)
      // An inset box-shadow with any visible colour paints over the box like a background.
      // An outer box-shadow with a large spread (or blur) paints well beyond its box, so a tiny
      // pseudo-element can cover the photograph with it; count spreads of 40px or more as a fill.
      const shadowFill = coloursIn(cs.boxShadow).some((c) => c.a > 0) &&
        (/inset/.test(cs.boxShadow) || (cs.boxShadow.match(/-?[\d.]+px/g) || []).slice(2).some((v) => Math.abs(parseFloat(v)) >= 40))
      // A thick border or outline paints over the box too.
      const borderFill = ['Top', 'Right', 'Bottom', 'Left'].some((side) => parseFloat(cs[`border${side}Width`]) >= 40 && cs[`border${side}Style`] !== 'none' && filled(rgba(cs[`border${side}Color`])))
      const outlineFill = parseFloat(cs.outlineWidth) >= 40 && cs.outlineStyle !== 'none' && filled(rgba(cs.outlineColor))
      const imageFill = /url\(/.test(cs.backgroundImage)
      return filled(bg) || grad || shadowFill || borderFill || outlineFill || imageFill
    }
    // Paint order, wherever the overlay sits in the DOM: sample a 7x7 grid over the photograph
    // (clipped to the viewport) with elementsFromPoint, pointer-events forced on so an overlay with
    // pointer-events: none is still hit. Anything above the image at a point that paints a fill
    // (itself or one of its pseudo-elements) covers that point; 25% or more of the points is an overlay.
    {
      const force = document.createElement('style')
      force.textContent = '*, *::before, *::after { pointer-events: auto !important; }'
      document.head.appendChild(force)
      const x0 = Math.max(ir.left, 0), x1 = Math.min(ir.right, innerWidth), y0 = Math.max(ir.top, 0), y1 = Math.min(ir.bottom, innerHeight)
      let points = 0
      const hits = new Map()
      if (x1 > x0 && y1 > y0) {
        for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) {
          const x = x0 + ((i + 0.5) / 7) * (x1 - x0), y = y0 + ((j + 0.5) / 7) * (y1 - y0)
          const stack = document.elementsFromPoint(x, y)
          const at = stack.indexOf(heroImg)
          points++
          const above = at < 0 ? stack : stack.slice(0, at)
          for (const el of above) {
            if (el.closest('#dev-feedback-root') || heroImg.contains(el)) continue
            // An ancestor of the image appears above it in the stack only through its own
            // pseudo-elements; its box paints below. Check only its pseudo-elements then.
            const own = ancestors.has(el) ? false : paintsFill(getComputedStyle(el))
            const ps = ['::before', '::after'].some((p) => { const c = getComputedStyle(el, p); return c.content && c.content !== 'none' && c.content !== 'normal' && paintsFill(c) })
            if (own || ps) { hits.set(el, (hits.get(el) || 0) + 1); break }
          }
        }
      }
      force.remove()
      for (const [el, n] of hits) if (points && n / points >= 0.25) add(3, `overlay above the photograph: ${desc(el)} (${n} of ${points} points)`)
    }
    for (const { el, cs, pseudo } of painted) {
      if (!paintsFill(cs)) continue
      if (pseudo) {
        // A pseudo-element of the image's ancestors or of anything in its section, positioned to sit
        // over it, is treated as an overlay.
        if ((ancestors.has(el) || section.contains(el)) && (cs.position === 'absolute' || cs.position === 'fixed')) add(3, `overlay ${desc(el, pseudo)}`)
        continue
      }
      if (el === heroImg || ancestors.has(el) || el.contains(heroImg)) continue
      const r = el.getBoundingClientRect()
      const ox = Math.max(0, Math.min(r.right, ir.right) - Math.max(r.left, ir.left))
      const oy = Math.max(0, Math.min(r.bottom, ir.bottom) - Math.max(r.top, ir.top))
      if (area && (ox * oy) / area >= 0.25 && section.contains(el)) add(3, `overlay ${desc(el)}`)
    }
  }
  // Tell 4: no rounded white card with a blue top stripe inside a two- or three-column grid.
  for (const { el, cs, pseudo } of painted) {
    const parent = pseudo ? el.parentElement : el.parentElement
    const pcs = parent && getComputedStyle(parent)
    const cols = pcs && pcs.display.includes('grid') ? pcs.gridTemplateColumns.split(' ').filter(Boolean).length : 0
    if (cols !== 2 && cols !== 3) continue
    const card = pseudo ? getComputedStyle(el) : cs
    if (!(parseFloat(card.borderTopLeftRadius) > 0 && isWhite(rgba(card.backgroundColor)))) continue
    const stripe = (!pseudo && parseFloat(cs.borderTopWidth) >= 2 && isBlue(rgba(cs.borderTopColor))) ||
      (pseudo && isBlue(rgba(cs.backgroundColor)) && parseFloat(cs.height) <= 10) ||
      (!pseudo && /inset/.test(cs.boxShadow) && coloursIn(cs.boxShadow).some(isBlue))
    if (stripe) add(4, desc(el, pseudo))
  }
  // Tell 5: no dashed or dotted border, no SVG stroke-dasharray, no pastel box.
  for (const { el, cs, pseudo } of painted) {
    for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
      if (/dashed|dotted/.test(cs[`border${side}Style`]) && parseFloat(cs[`border${side}Width`]) > 0) { add(5, `${cs[`border${side}Style`]} border on ${desc(el, pseudo)}`); break }
    }
    if (/dashed|dotted/.test(cs.outlineStyle) && parseFloat(cs.outlineWidth) > 0 && !pseudo) add(5, `dashed outline on ${desc(el)}`)
    const bg = rgba(cs.backgroundColor)
    if (filled(bg)) { const x = hsl(bg); if (x.l > 85 && x.s > 25) add(5, `pastel ${cs.backgroundColor} on ${desc(el, pseudo)}`) }
  }
  for (const s of document.querySelectorAll('svg *')) {
    const da = s.getAttribute('stroke-dasharray') || getComputedStyle(s).strokeDasharray
    if (da && da !== 'none') add(5, `stroke-dasharray on ${s.tagName}`)
  }
  // Tell 7: no browser chrome: the legacy component's classes, or three small circles in a bar.
  for (const el of els) {
    if (/\b(demo-titlebar|shot-frame|browser-chrome)\b/.test(el.className)) add(7, desc(el))
    const kids = [...el.children]
    if (kids.length === 3 && kids.every((k) => { const r = k.getBoundingClientRect(); const c = getComputedStyle(k); return r.width > 0 && r.width <= 16 && Math.abs(r.width - r.height) < 2 && parseFloat(c.borderTopLeftRadius) >= r.width / 2 - 0.5 && filled(rgba(c.backgroundColor)) })) add(7, `three dots in ${desc(el)}`)
  }
  // Tell 8: no status chip (under 40px tall, pill radius, filled), except a or button to the contact page.
  for (const el of els) {
    const r = el.getBoundingClientRect()
    if (!(r.height > 0 && r.height < 40)) continue
    const cs = getComputedStyle(el)
    if (!(parseFloat(cs.borderTopLeftRadius) >= r.height / 2 - 0.5 && filled(rgba(cs.backgroundColor)))) continue
    const contact = (el.tagName === 'A' || el.tagName === 'BUTTON') && /\/contact\/?$/.test(el.getAttribute('href') || el.closest('a')?.getAttribute('href') || '')
    if (!contact) add(8, desc(el))
  }
  // Tell 9: no link whose visible text ends in an arrow, or that draws one with a pseudo-element or a trailing SVG.
  const ARROW = /[→›»↗➔➜➝➞⟶⇒>❯❱▸▶►⟩⮕〉⇢⇨]\s*$/
  for (const a of document.querySelectorAll('a')) {
    if (ARROW.test(a.innerText || '')) add(9, `arrow text in link "${a.innerText.trim().slice(-20)}"`)
    for (const p of ['::before', '::after']) {
      const c = getComputedStyle(a, p).content
      if (c && c !== 'none' && c !== 'normal' && (/[→›»↗➔➜➝➞⟶⇒>❯❱▸▶►⟩⮕〉⇢⇨]/.test(c) || /url\(/.test(c))) add(9, `arrow in ${p} of link`)
      // A shape drawn by the pseudo-element itself: empty content with a border or a transform
      // (the CSS chevron), or a filled background box.
      if (c && c !== 'none' && c !== 'normal') {
        const pc = getComputedStyle(a, p)
        const text = c.replace(/^["']|["']$/g, '').trim()
        const bordered = ['Top', 'Right', 'Bottom', 'Left'].some((side) => parseFloat(pc[`border${side}Width`]) > 0 && pc[`border${side}Style`] !== 'none')
        const drawn = bordered || (pc.transform && pc.transform !== 'none') || filled(rgba(pc.backgroundColor)) || /gradient|url\(/.test(pc.backgroundImage)
        if (!text && drawn) add(9, `shape drawn in ${p} of link`)
      }
    }
    const last = a.lastElementChild
    if (last && last.tagName.toLowerCase() === 'svg') add(9, 'trailing svg in link')
  }
  // The avoid list, on every painted element.
  const avoid = { cream: 0, monospace: 0, numerals: 0, 'gradient text': 0, emoji: 0, 'glass (backdrop-filter)': 0 }
  for (const { el, cs, pseudo } of painted) {
    const bg = rgba(cs.backgroundColor)
    if (filled(bg)) { const x = hsl(bg); if (x.l > 90 && x.s > 20 && x.h >= 20 && x.h <= 65) avoid.cream++ }
    if (/\btext\b/.test(cs.backgroundClip || cs.webkitBackgroundClip || '')) avoid['gradient text']++
    if (cs.backdropFilter && cs.backdropFilter !== 'none') avoid['glass (backdrop-filter)']++
    if (pseudo) { if (/\p{Extended_Pictographic}/u.test(cs.content)) avoid.emoji++; continue }
    const t = ownText(el)
    if (!t) continue
    if (/monospace|courier|menlo|consolas|mono\b/i.test(cs.fontFamily) && !el.closest('code,pre,kbd,samp')) avoid.monospace++
    if (/\p{Extended_Pictographic}/u.test(t)) avoid.emoji++
    const isLabel = /^H[1-6]$/.test(el.tagName) || cs.textTransform === 'uppercase' || /label/.test(el.className)
    if (isLabel && /(^|\D)0[1-9](\D|$)/.test(t)) avoid.numerals++
  }
  // Sibling traits, on the home page only (trait 6 is not in the pilot).
  let traits = null
  if (path === '/') {
    traits = {}
    const fam = (el) => el ? getComputedStyle(el).fontFamily.split(',')[0].replace(/['"]/g, '').trim() : ''
    const tracked = els.some((e) => /Source Sans 3/.test(fam(e)) && getComputedStyle(e).textTransform === 'uppercase' && parseFloat(getComputedStyle(e).letterSpacing) / parseFloat(getComputedStyle(e).fontSize) >= 0.1 && ownText(e))
    traits[1] = fam(document.querySelector('h1')) === 'Playfair Display' && fam(document.querySelector('h2')) === 'Playfair Display' && fam(document.querySelector('main p')) === 'Lora' && tracked
    const textEls = els.filter((e) => ownText(e) && visible(e))
    const orangeOutside = textEls.filter((e) => isOrange(rgba(getComputedStyle(e).color)) && !e.closest('a,button'))
    const navyBg = els.some((e) => { const c = rgba(getComputedStyle(e).backgroundColor); return c && c.a > 0 && c.r === 0 && c.g === 48 && c.b === 73 })
    const blueText = textEls.some((e) => isBlue(rgba(getComputedStyle(e).color)))
    traits[2] = orangeOutside.length === 0 && navyBg && blueText
    const header = document.querySelector('header')
    const pills = header ? [...header.querySelectorAll('a,button')].filter((e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return visible(e) && parseFloat(c.borderTopLeftRadius) >= r.height / 2 - 0.5 && isOrange(rgba(c.backgroundColor)) }) : []
    traits[3] = !!header && isWhite(rgba(getComputedStyle(header).backgroundColor)) && pills.length === 1
    const ir = heroImg ? heroImg.getBoundingClientRect() : null
    traits[4] = !!ir && ir.width >= vw * 0.5 - 1 && ir.right >= vw - 1 && !counts[3]
    traits[5] = els.some((e) => { const c = rgba(getComputedStyle(e).backgroundColor); const r = e.getBoundingClientRect(); return c && c.r === 0 && c.g === 48 && c.b === 73 && r.width >= vw * 0.95 && [...e.querySelectorAll('*')].some((k) => /\d/.test(ownText(k)) && parseFloat(getComputedStyle(k).fontSize) >= 40) })
    traits[7] = els.some((panel) => {
      const pr = panel.getBoundingClientRect()
      if (!(parseFloat(getComputedStyle(panel).borderTopLeftRadius) >= 10 && pr.width > 200)) return false
      const img = [...panel.querySelectorAll('img')].find((i) => { const r = i.getBoundingClientRect(); return (r.width * r.height) / (pr.width * pr.height) >= 0.9 })
      if (!img) return false
      // The card may sit inside the panel or beside it (the panel's parent), overlapping its edge.
      return [...panel.parentElement.querySelectorAll('*')].filter((c) => c !== panel && !c.contains(panel)).some((c) => {
        if (!isWhite(rgba(getComputedStyle(c).backgroundColor))) return false
        const r = c.getBoundingClientRect()
        const inside = r.top < pr.bottom && r.bottom > pr.top && r.left < pr.right && r.right > pr.left
        const crosses = r.bottom > pr.bottom + 1 || r.top < pr.top - 1 || r.left < pr.left - 1 || r.right > pr.right + 1
        return inside && crosses
      })
    })
    const words = (h1?.textContent || '').trim().split(/\s+/).filter(Boolean).length
    const next = h1?.nextElementSibling
    const supporting = h1 ? [...h1.parentElement.children].filter((c) => c.tagName === 'P') : []
    traits[8] = !!h1 && words <= 10 && next?.tagName === 'P' && supporting.length === 1
  }
  return { counts, notes, avoid, traits, heroGeom }
}

// ---------- run ----------
const srv = await serveDist('dist', undefined, { base: 'auto' })
const browser = await chromium.launch()
try {
  for (const path of ONLY === 10 ? [] : TELL_PAGES) {
    for (const [w, h] of WIDTHS) {
      const page = await browser.newPage({ viewport: { width: w, height: h } })
      const resp = await page.goto(`${srv.url}${path}`, { waitUntil: 'networkidle' })
      await assertApp(page)
      await page.evaluate(() => document.fonts.ready)
      if (resp.status() !== 200) fail(`status ${resp.status()} for ${path}`)
      const r = await page.evaluate(audit, { path, vw: w })
      for (const t of [1, 2, 3, 4, 5, 7, 8, 9]) {
        const n = r.counts[t] || 0
        const line = `tell ${t} at ${w} (${path}): ${n}${n ? ` [${r.notes[t].slice(0, 3).join('; ')}]` : ''}`
        if (n) fail(line); else console.log(line)
      }
      // Tell 6 (W-03 D5, asserted from Part B): no run of four or more consecutive full-width bands
      // whose backgrounds alternate between exactly two colours, whatever their heights. A band is a
      // block in <main> at least 95% of the viewport wide; a transparent wrapper holding two or more
      // such blocks is descended into. A band's colour is its own, or the nearest ancestor's.
      const t6 = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth
        const opaque = (e) => { const m = /rgba?\(([^)]+)\)/.exec(getComputedStyle(e).backgroundColor); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return (p[3] ?? 1) > 0 ? p.slice(0, 3).join(',') : null }
        const eff = (e) => { for (let x = e; x; x = x.parentElement) { const c = opaque(x); if (c) return c } return '255,255,255' }
        const wide = (e) => { const r = e.getBoundingClientRect(); return r.width >= vw * 0.95 && r.height > 0 }
        const bands = []
        const walk = (el) => {
          for (const c of el.children) {
            if (!wide(c)) continue
            const kids = [...c.children].filter(wide)
            if (!opaque(c) && kids.length >= 2) walk(c)
            else bands.push({ c: eff(c), id: c.tagName.toLowerCase() + (c.className && typeof c.className === 'string' ? '.' + c.className.split(' ')[0] : '') })
          }
        }
        const main = document.querySelector('main')
        if (main) walk(main)
        const runs = []
        let start = 0
        for (let i = 1; i <= bands.length; i++) {
          const alt = i < bands.length && bands[i].c !== bands[i - 1].c && (i - start < 2 || bands[i].c === bands[i - 2].c)
          if (!alt) { if (i - start >= 4) runs.push(bands.slice(start, i).map((b) => b.id).join(' ')); start = i - (i < bands.length && bands[i].c !== bands[i - 1].c ? 1 : 0) }
        }
        return { n: runs.length, bands: bands.length, runs }
      })
      {
        const line = `tell 6 at ${w} (${path}): ${t6.n} (${t6.bands} bands)${t6.n ? ` [${t6.runs.slice(0, 2).join('; ')}]` : ''}`
        if (t6.n) fail(line); else console.log(line)
      }
      for (const [k, n] of Object.entries(r.avoid)) {
        const line = `avoid ${k} at ${w} (${path}): ${n}`
        if (n) fail(line); else console.log(line)
      }
      if (r.traits) {
        let n = 0
        // Trait 7 (the rounded photo panel with its overlapping card) is required, not slack: D4.2
        // builds it, and mutation w02-panel-no-photo must go red when its photograph is removed.
        for (const t of [1, 2, 3, 4, 5, 7, 8]) {
          const line = `trait ${t}: ${r.traits[t] ? 'yes' : 'no'} (at ${w})`
          if (t === 7 && !r.traits[t]) fail(line); else console.log(line)
          if (r.traits[t]) n++
        }
        console.log('trait 6: not in pilot')
        const line = `traits: ${n} of 7 in pilot (at ${w})`
        if (n < 6) fail(line); else console.log(line)
      }
      // Check 11: the hero's supporting line and its own Support action end inside the first screen.
      if (path === '/' && w === 390) {
        const b = await page.evaluate(() => {
          const line = document.querySelector('[data-origo-pilot="hero"] .hero-line')
          const act = document.querySelector('[data-origo-pilot="hero"] .hero-action')
          const ok = (e) => e && e.getBoundingClientRect().height > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none'
          if (!ok(line) || !ok(act)) return null
          return Math.ceil(Math.max(line.getBoundingClientRect().bottom, act.getBoundingClientRect().bottom) + window.scrollY)
        })
        if (b === null) fail('hero element missing')
        else if (b > 844) fail(`hero bottom at 390: ${b}`)
        else console.log(`hero bottom at 390: ${b}`)
      }
      await page.close()
    }
  }

  // Check 10: every built route reachable from the header on every page, at three widths, with
  // JavaScript on and off, by a real click on a visible, unobscured link.
  const expected = routes.length
  for (const [w, h] of NAV_SIZES) {
    for (const js of [true, false]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, javaScriptEnabled: js })
      const page = await ctx.newPage()
      const reachedEverywhere = new Set(routes)
      const missesFrom = new Map()
      for (const from of routes) {
        for (const to of routes) {
          const miss = (why) => { reachedEverywhere.delete(to); if (!missesFrom.has(from)) missesFrom.set(from, new Set()); missesFrom.get(from).add(to); fail(`nav unreachable: ${to} (from ${from} at ${w}, js ${js ? 'on' : 'off'}: ${why})`) }
          await page.goto(`${srv.url}${from}`)
          if (from === routes[0] && to === routes[0]) await assertApp(page)
          const selector = `header a[href="${at(to)}"]`
          let link = null
          for (const cand of await page.locator(selector).all()) if (await cand.isVisible()) { link = cand; break }
          if (!link) {
            // The menu by its accessible name: a <summary> or a <button> reading "Menu".
            const menu = page.locator('header summary, header button', { hasText: /^\s*Menu\s*$/ })
            if ((await menu.count()) === 0 || !(await menu.first().isVisible())) { miss('no visible link and no visible Menu'); continue }
            await menu.first().click()
            for (const cand of await page.locator(selector).all()) if (await cand.isVisible()) { link = cand; break }
            if (!link) { miss('not in the open menu'); continue }
          }
          const probe = await link.evaluate((a) => {
            const cs = getComputedStyle(a)
            const r = a.getBoundingClientRect()
            if (cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0 || r.width === 0 || r.height === 0) return 'not visible'
            const doc = document.scrollingElement
            if (doc.scrollWidth > doc.clientWidth + 1) return 'horizontal scroll'
            for (let p = a.parentElement; p; p = p.parentElement) {
              const pc = getComputedStyle(p)
              if (/(auto|scroll)/.test(pc.overflowX) && p.scrollWidth > p.clientWidth + 1) return 'horizontal scroll in a container'
            }
            a.scrollIntoView({ block: 'center' })
            const r2 = a.getBoundingClientRect()
            const hit = document.elementFromPoint(r2.left + r2.width / 2, r2.top + r2.height / 2)
            return hit && (hit === a || a.contains(hit)) ? 'ok' : `covered by ${hit ? hit.tagName.toLowerCase() + '.' + hit.className : 'nothing'}`
          })
          if (probe !== 'ok') { miss(probe); continue }
          const [resp] = await Promise.all([page.waitForNavigation(), link.click()])
          const h1 = (await page.locator('h1').first().textContent().catch(() => '')) || ''
          const landed = new URL(page.url()).pathname
          if (!resp || resp.status() !== 200) miss(`status ${resp ? resp.status() : 'none'}`)
          else if (landed !== at(to)) miss(`landed on ${landed}`)
          else if (!h1.trim()) miss('no h1 on the target page')
        }
      }
      for (const from of routes) {
        const n = expected - (missesFrom.get(from) || new Set()).size
        const l = `nav: ${n} of ${expected} reachable at ${w} (js ${js ? 'on' : 'off'}) on ${from}`
        if (n < expected) fail(l); else console.log(l)
      }
      const line = `nav: ${reachedEverywhere.size} of ${expected} reachable at ${w} (js ${js ? 'on' : 'off'})`
      if (reachedEverywhere.size < expected) fail(line); else console.log(line)
      await ctx.close()
    }
  }
  // Keyboard: at 390, from the top of each page, Tab to the Menu, open it with Enter, then Tab
  // through every expected link.
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
    const page = await ctx.newPage()
    for (const from of routes) {
      await page.goto(`${srv.url}${from}`)
      let onMenu = false
      for (let i = 0; i < 30 && !onMenu; i++) {
        await page.keyboard.press('Tab')
        onMenu = await page.evaluate(() => /^(SUMMARY|BUTTON)$/.test(document.activeElement?.tagName) && /^\s*Menu\s*$/.test(document.activeElement.textContent))
      }
      const seen = new Set()
      if (onMenu) {
        await page.keyboard.press('Enter')
        for (let i = 0; i < 40; i++) {
          await page.keyboard.press('Tab')
          const href = await page.evaluate(() => (document.activeElement?.closest('.nav-menu') ? document.activeElement.getAttribute('href') : null))
          if (href) seen.add(href)
        }
      }
      const n = routes.filter((r) => seen.has(at(r))).length
      const line = `nav keyboard: ${n} of ${expected} (from ${from})`
      if (n < expected) fail(line); else console.log(line)
    }
    await ctx.close()
  }
} finally {
  await browser.close()
  await srv.close()
}
console.log(failures.length ? `tells check: ${failures.length} failing line(s)` : 'tells check: ok')
process.exit(failures.length ? 1 : 0)
