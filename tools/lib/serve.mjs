// Origo site W-02 D5: a static file server over a built dist/, for the local checks.
//   const { url, close } = await serveDist('dist', 5292)
// A folder serves its index.html; a missing path is 404. Never used against the live site.
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize, resolve } from 'node:path'

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.txt': 'text/plain',
}

/** The base a built dist/ was made for, read from its index.html's asset links ("/" or "/preview/"). */
export function builtBase(dir) {
  const html = readFileSync(join(resolve(dir), 'index.html'), 'utf8')
  const m = /(?:src|href)="(\/[^"]*?)(?:_astro|assets)\//.exec(html)
  return m ? m[1] : '/'
}

// W-03 Part B (P4.4): `base` mounts dist/ at that path ("/preview/"), so a preview build is checked
// as the deploy built it. The built HTML decides the base: base: 'auto' reads it; a given base that
// disagrees with the HTML, or a VITE_BASE that disagrees, fails. With no base, behaviour is as before
// (a /preview/ build is refused), so the older callers are unaffected. The returned url ends at the
// base without its trailing slash ("http://127.0.0.1:5292/preview"), so callers append a route.
export function serveDist(dir, port = Number(process.env.PORT || 5292), opts = {}) {
  const root = resolve(dir)
  if (!existsSync(join(root, 'index.html'))) throw new Error(`no built site in ${dir} (run npm run build)`)
  const html = builtBase(dir)
  let base = '/'
  if (opts.base == null) {
    if (html === '/preview/') throw new Error(`${dir} was built for /preview/; rebuild for local checks with VITE_BASE unset (npm run build)`)
  } else {
    base = opts.base === 'auto' ? html : opts.base
    if (!base.endsWith('/')) base += '/'
    if (base !== html) throw new Error(`base ${base} disagrees with the built HTML (${html})`)
    const env = process.env.VITE_BASE
    if (env && (env.endsWith('/') ? env : env + '/') !== html) throw new Error(`VITE_BASE ${env} disagrees with the built HTML (${html})`)
  }
  const server = createServer((req, res) => {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    if (base !== '/') {
      if (path === base.slice(0, -1)) { res.statusCode = 301; res.setHeader('Location', base); return res.end() }
      if (!path.startsWith(base)) { res.statusCode = 404; return res.end('not found') }
      path = '/' + path.slice(base.length)
    }
    let file = normalize(join(root, path))
    if (!file.startsWith(root)) { res.statusCode = 403; return res.end() }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
    if (!existsSync(file) || !statSync(file).isFile()) { res.statusCode = 404; return res.end('not found') }
    res.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream')
    createReadStream(file).pipe(res)
  })
  return new Promise((ok, fail) => {
    server.once('error', fail)
    server.listen(port, '127.0.0.1', () => ok({
      url: `http://127.0.0.1:${port}${base === '/' ? '' : base.slice(0, -1)}`,
      origin: `http://127.0.0.1:${port}`,
      base,
      close: () => new Promise((r) => server.close(r)),
    }))
  })
}

/** Every built route: each folder under dir holding an index.html, as "/", "/story/", ... */
import { readdirSync } from 'node:fs'
export function builtRoutes(dir) {
  const out = []
  const walk = (d, rel) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory()) walk(join(d, e.name), `${rel}${e.name}/`)
      else if (e.name === 'index.html') out.push(rel)
    }
  }
  walk(resolve(dir), '/')
  return out.sort()
}

/** Fails unless the page is this app (W-00 Conventions: every harness asserts the app meta first). */
export async function assertApp(page) {
  const app = await page.locator('meta[name="app"]').getAttribute('content').catch(() => null)
  if (app !== 'origo-site') throw new Error(`app meta missing (got ${app}); refusing to drive another app`)
}
