import { useEffect, useRef, useState } from 'react'
import { NAV_TABS as TABS, hashFor, type TabRoute } from '../lib/router'
import { TabIcon } from '../illustrations/icons'
import { T } from './T'

/** Sticky slate nav: wordmark, five tab links with an active underline,
 *  and a thin teal reading-progress bar along the bottom edge. */
export function TopNav({ route }: { route: TabRoute }) {
  const barRef = useRef<HTMLDivElement>(null)
  const navRef = useRef<HTMLElement>(null)

  useEffect(() => {
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const el = barRef.current
        if (!el) return
        const max = document.documentElement.scrollHeight - window.innerHeight
        const k = max > 0 ? Math.min(1, window.scrollY / max) : 0
        el.style.transform = `scaleX(${k})`
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [route])

  // Phone cue: when the tab row overflows, show a fade and an arrow on the side
  // that has more tabs, so a reader can see that more pages exist.
  const [more, setMore] = useState({ left: false, right: false })
  useEffect(() => {
    const el = navRef.current
    if (!el) return
    const update = () => {
      const max = el.scrollWidth - el.clientWidth
      setMore({ left: el.scrollLeft > 4, right: max - el.scrollLeft > 4 })
    }
    update()
    el.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    // late web fonts can widen the row without a resize event
    const ro = new ResizeObserver(update)
    ro.observe(el)
    if (el.firstElementChild) ro.observe(el.firstElementChild)
    return () => {
      ro.disconnect()
      el.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [route])
  const nudge = (dir: 1 | -1) => {
    const el = navRef.current
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: 'smooth' })
  }

  // keep the active link visible when the nav row scrolls horizontally (mobile)
  useEffect(() => {
    const active = navRef.current?.querySelector('.nav-link.active')
    active?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [route])

  return (
    <div className="topnav">
      <div className="topnav-inner">
        <a className="brand" href={hashFor('story')}>
          Ori<span>go</span>
        </a>
        <div
          className={`nav-wrap${more.left ? ' more-left' : ''}${more.right ? ' more-right' : ''}`}
        >
        {more.left && (
          <button type="button" className="nav-more nav-more-left" onClick={() => nudge(-1)} aria-label="Show earlier pages">
            ‹
          </button>
        )}
        <nav ref={navRef} className="nav-links" aria-label="Essay sections">
          {TABS.map((tab) => (
            <a
              key={tab.route}
              href={hashFor(tab.route)}
              className={`nav-link ${tab.route === route ? 'active' : ''}`}
              aria-current={tab.route === route ? 'page' : undefined}
            >
              <TabIcon route={tab.route} />
              <T id={tab.navId} field="label" />
            </a>
          ))}
        </nav>
        {more.right && (
          <button type="button" className="nav-more nav-more-right" onClick={() => nudge(1)} aria-label="Show more pages">
            ›
          </button>
        )}
        </div>
      </div>
      <div className="nav-progress" aria-hidden="true">
        <div ref={barRef} className="nav-progress-fill" />
      </div>
    </div>
  )
}
