// Plan 2026-12-17, item C2: the /story/ chapter rail (Story.tsx ChapterRail). Marks the chapter being
// read with aria-current="location" and a fill on the rail (an IntersectionObserver, no scroll handler).
// Under 1200 px the rail is a sticky bar: "4/9 · <chapter>" that opens and closes the list.
const nav = document.querySelector<HTMLElement>('nav[data-rail]')
if (nav) {
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('.rail-list a')]
  const heads = links.map((a) => document.getElementById(a.hash.slice(1))!)
  const toggle = nav.querySelector<HTMLButtonElement>('.rail-toggle')!
  const count = toggle.querySelector<HTMLElement>('.rail-count')!
  const now = toggle.querySelector<HTMLElement>('.rail-now')!
  const narrow = matchMedia('(max-width: 1199px)')
  const LINE = 0.25 // a chapter starts when its heading passes the top quarter of the viewport (short chapters still light up)

  const update = () => {
    let cur = -1
    heads.forEach((h, i) => { if (h.getBoundingClientRect().top < innerHeight * LINE) cur = i })
    links.forEach((a, i) => (i === cur ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')))
    nav.style.setProperty('--rail-fill', String(cur < 0 ? 0 : (cur + 1) / links.length))
    count.textContent = cur < 0 ? '' : `${cur + 1}/${links.length}`
    now.textContent = (cur < 0 ? heads[0] : heads[cur]).textContent ?? ''
  }
  const io = new IntersectionObserver(update, { rootMargin: `0px 0px -${100 - LINE * 100}% 0px` })
  heads.forEach((h) => io.observe(h))
  // A long jump can land past a heading without it crossing the line: settle once the scroll ends.
  addEventListener('scrollend', update, { passive: true })

  const setOpen = (open: boolean) => {
    toggle.setAttribute('aria-expanded', String(open))
    nav.classList.toggle('is-open', open)
  }
  const apply = () => {
    toggle.hidden = !narrow.matches
    nav.classList.toggle('is-collapsible', narrow.matches)
    setOpen(false)
  }
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'))
  links.forEach((a) => a.addEventListener('click', () => narrow.matches && setOpen(false)))
  narrow.addEventListener('change', apply)
  apply()
  update()
}
