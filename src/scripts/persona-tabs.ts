// Plan 2026-12-17, item B: progressive enhancement for /church/ "Who it serves" (PersonaTabs.tsx).
// At 600 px and wider: an ARIA tablist (one tab stop, arrow keys, Home/End), one panel shown, no autoplay.
// Narrower, or without JavaScript: the server's stacked sections, untouched.
const wide = matchMedia('(min-width: 600px)')

for (const root of document.querySelectorAll<HTMLElement>('[data-persona-tabs]')) {
  const bar = root.querySelector<HTMLElement>('.persona-tabs-bar')!
  const tabs = [...bar.querySelectorAll<HTMLButtonElement>('button')]
  const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')!)!)
  let current = 0

  const select = (i: number, focus = false) => {
    current = i
    tabs.forEach((t, j) => {
      t.setAttribute('aria-selected', String(j === i))
      t.tabIndex = j === i ? 0 : -1
      panels[j].hidden = j !== i
    })
    if (focus) tabs[i].focus()
  }
  const on = () => {
    root.classList.add('is-tabbed')
    bar.hidden = false
    bar.setAttribute('role', 'tablist')
    tabs.forEach((t, j) => {
      t.setAttribute('role', 'tab')
      panels[j].setAttribute('role', 'tabpanel')
      panels[j].setAttribute('aria-labelledby', t.id)
      panels[j].tabIndex = 0
    })
    select(current)
  }
  const off = () => {
    root.classList.remove('is-tabbed')
    bar.hidden = true
    bar.removeAttribute('role')
    tabs.forEach((t, j) => {
      for (const a of ['role', 'aria-selected']) t.removeAttribute(a)
      t.removeAttribute('tabindex')
      panels[j].hidden = false
      for (const a of ['role', 'aria-labelledby', 'tabindex']) panels[j].removeAttribute(a)
    })
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(i))
    t.addEventListener('keydown', (e) => {
      const n = tabs.length
      const to = { ArrowRight: (current + 1) % n, ArrowLeft: (current - 1 + n) % n, Home: 0, End: n - 1 }[e.key]
      if (to === undefined) return
      e.preventDefault()
      select(to, true)
    })
  })
  const apply = () => (wide.matches ? on() : off())
  wide.addEventListener('change', apply)
  apply()
}
