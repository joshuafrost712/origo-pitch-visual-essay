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

export function serveDist(dir, port = Number(process.env.PORT || 5292)) {
  const root = resolve(dir)
  if (!existsSync(join(root, 'index.html'))) throw new Error(`no built site in ${dir} (run npm run build)`)
  if (/(?:src|href)="\/preview\/assets\//.test(readFileSync(join(root, 'index.html'), 'utf8'))) {
    throw new Error(`${dir} was built for /preview/; rebuild for local checks with VITE_BASE unset (npm run build)`)
  }
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    let file = normalize(join(root, path))
    if (!file.startsWith(root)) { res.statusCode = 403; return res.end() }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
    if (!existsSync(file) || !statSync(file).isFile()) { res.statusCode = 404; return res.end('not found') }
    res.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream')
    createReadStream(file).pipe(res)
  })
  return new Promise((ok, fail) => {
    server.once('error', fail)
    server.listen(port, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${port}`, close: () => new Promise((r) => server.close(r)) }))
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
