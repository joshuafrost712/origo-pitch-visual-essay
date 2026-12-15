import { href, type Node } from './content'
import { Txt } from './Txt'

// Origo site W-02 D1: the header on every page. The eight labels and the Support pill come from
// site.json. Wide screens show the labels in a row; below the breakpoint they sit behind one
// <details> element whose <summary> is named "Menu", so the menu opens without JavaScript and from
// the keyboard (Enter on the summary). There is no sideways-scrolling tab row (defect g).
// The links are site.json's site.nav.* entries, in file order; the menu and the wide row share them.
// An entry without an href is a label only and makes no link.
const navIds = (site: Map<string, Node>) => [...site.keys()].filter((k) => k.startsWith('site.nav.') && site.get(k)?.href)

function NavList({ site, current }: { site: Map<string, Node>; current: string }) {
  return (
    <ul>
      {navIds(site).map((id) => {
        const path = site.get(id)?.href ?? '/'
        return (
          <li key={id}>
            <a href={href(path)} aria-current={path === current ? 'page' : undefined}>
              <Txt map={site} id={id} field="label" />
            </a>
          </li>
        )
      })}
    </ul>
  )
}

export function Header({ site, current }: { site: Map<string, Node>; current: string }) {
  const action = site.get('site.header.action')
  return (
    <header className="site-header">
      <div className="container header-row">
        <a className="mark" href={href('/')}>
          <Txt map={site} id="site.header.name" />
        </a>
        <nav className="nav-wide" aria-label="Main">
          <NavList site={site} current={current} />
        </nav>
        <a className="pill" href={href(action?.href ?? '/contact/')}>
          <Txt map={site} id="site.header.action" field="label" />
        </a>
        <details className="nav-menu">
          <summary>Menu</summary>
          <nav aria-label="Main menu">
            <NavList site={site} current={current} />
          </nav>
        </details>
      </div>
    </header>
  )
}

export function Footer({ site }: { site: Map<string, Node> }) {
  return (
    <footer className="site-footer">
      <div className="container">
        <Txt map={site} id="site.footer.credit" as="p" />
        <Txt map={site} id="site.footer.working-name" as="p" />
        <p className="footer-links">
          {['data', 'roadmap', 'voices'].map((k) => (
            <a key={k} href={href(site.get(`site.footer.${k}`)?.href ?? '/')}><Txt map={site} id={`site.footer.${k}`} field="label" /></a>
          ))}
        </p>
      </div>
    </footer>
  )
}
