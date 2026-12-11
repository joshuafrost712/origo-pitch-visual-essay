#!/usr/bin/env node
// W-03 Part A (A4, from D3): no hardcoded copy in the new pages' code.
//   node tools/check-island-copy.mjs
// Pass 1: every JSX text node, and every string prop (except className, style, key, id, href, src,
// role, lang, width, height, loading, decoding, viewBox, d and other drawing attributes, and data-*),
// of three or more words in src/site/, src/pages/, src/layouts/, src/demos/ and src/components/,
// fails with "hardcoded copy: <file>:<line> <text>". Words the reader sees must come from a deck block
// (value() or <Txt>).
// W-03 Part B (P4.3): while the old app stays at /legacy/, a file only the old app reaches is exempt.
// The set is found here, not listed: relative imports are walked from src/legacy/mount.tsx, then every
// file reachable from src/site/, src/layouts/ and src/pages/ (less legacy.astro) is removed from it.
// It prints "old-app files exempt: <n>". A new file the old app does not import is scanned.
// Pass 2 (A5 item 6): any import under src/site/ that reaches the legacy components, illustrations or
// content loader at any depth, the legacy T renderer, or essay-content.json, fails with
// "legacy import: <file>:<line>". A module that must be allowed is named in the spec first.
// Exempt by name: src/pages/legacy.astro, the shell that mounts the old app at /legacy/ (its title is
// the old essay's), which Part B removes with /legacy/ itself.
// Prints the exempt count, then any hits; exit 1 on any hit. Needs no vault.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import ts from 'typescript'

const ROOT = process.cwd()
const DIRS = ['src/site', 'src/pages', 'src/layouts', 'src/demos', 'src/components']
const SKIP_PROPS = /^(className|style|key|id|href|src|srcSet|sizes|role|lang|width|height|loading|decoding|viewBox|d|fill|stroke|transform|preserveAspectRatio|focusable|vectorEffect|type|rel|target|as|field|prefix|name|map|page|current|alt|aria-hidden|data-.*)$/
const hits = []
const words = (s) => s.split(/\s+/).filter((w) => /\p{L}/u.test(w)).length

function walk(dir, ext = /\.(tsx|astro)$/) {
  const out = []
  for (const e of readdirSync(dir)) {
    const p = join(dir, e)
    if (statSync(p).isDirectory()) out.push(...walk(p, ext))
    else if (ext.test(e)) out.push(p)
  }
  return out
}

function scanTsx(file, text, lineOffset = 0) {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const at = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1 + lineOffset
  const visit = (n) => {
    if (ts.isJsxText(n)) {
      const t = n.text.replace(/\s+/g, ' ').trim()
      if (words(t) >= 3) hits.push(`hardcoded copy: ${file}:${at(n)} ${t.slice(0, 80)}`)
    } else if (ts.isJsxAttribute(n)) {
      const name = n.name.getText(sf)
      const init = n.initializer
      let s = null
      if (init && ts.isStringLiteral(init)) s = init.text
      else if (init && ts.isJsxExpression(init) && init.expression && (ts.isStringLiteral(init.expression) || ts.isNoSubstitutionTemplateLiteral(init.expression))) s = init.expression.text
      // alt and aria-label are skipped by name only when they are expressions; a literal is copy.
      const literalCopyProp = /^(alt|aria-label|title|placeholder)$/.test(name)
      if (s !== null && (literalCopyProp || !SKIP_PROPS.test(name)) && words(s) >= 3) hits.push(`hardcoded copy: ${file}:${at(n)} ${name}="${s.slice(0, 80)}"`)
    }
    ts.forEachChild(n, visit)
  }
  visit(sf)
}

// ---------- the import walk (P4.3) ----------
const EXTS = ['', '.tsx', '.ts', '.jsx', '.js', '.mjs', '.astro', '/index.tsx', '/index.ts']
function resolveImport(fromAbs, spec) {
  for (const e of EXTS) {
    const p = resolve(dirname(fromAbs), spec + e)
    if (existsSync(p) && statSync(p).isFile()) return p
  }
  return null
}
function importsOf(abs) {
  const text = readFileSync(abs, 'utf8')
  const specs = [...text.matchAll(/(?:from\s+|import\s*\(?\s*|<script[^>]*\bsrc=)['"](\.{1,2}\/[^'"]+)['"]/g)].map((m) => m[1])
  return specs.map((sp) => resolveImport(abs, sp)).filter((p) => p && /\.(tsx?|jsx?|mjs|astro)$/.test(p))
}
function reach(starts) {
  const seen = new Set()
  const stack = [...starts]
  while (stack.length) {
    const f = stack.pop()
    if (seen.has(f)) continue
    seen.add(f)
    stack.push(...importsOf(f))
  }
  return seen
}
const oldApp = reach([join(ROOT, 'src/legacy/mount.tsx')])
const siteRoots = [...walk(join(ROOT, 'src/site'), /\.(tsx?|mjs|js)$/), ...walk(join(ROOT, 'src/layouts'), /\.(astro|tsx?)$/), ...walk(join(ROOT, 'src/pages'), /\.(astro|tsx?)$/)]
  .filter((p) => relative(ROOT, p) !== 'src/pages/legacy.astro')
const site = reach(siteRoots)
const exempt = new Set([...oldApp].filter((f) => !site.has(f)))
console.log(`old-app files exempt: ${exempt.size}`)

for (const dir of DIRS) {
  for (const abs of walk(join(ROOT, dir))) {
    const file = relative(ROOT, abs)
    if (file === 'src/pages/legacy.astro' || exempt.has(abs)) continue
    const text = readFileSync(abs, 'utf8')
    if (file.endsWith('.tsx')) scanTsx(file, text)
    else {
      // .astro: the template after the frontmatter, read as TSX (Astro templates are JSX-like).
      const m = /^---\n[\s\S]*?\n---\n/.exec(text)
      const body = m ? text.slice(m[0].length) : text
      const offset = m ? m[0].split('\n').length - 1 : 0
      scanTsx(file, `<>${body.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '')}</>`, offset)
    }
  }
}

// Pass 2: the legacy import grep, over src/site at any depth.
const LEGACY = /from\s+['"](?:\.{1,2}\/)*(?:components|illustrations|lib\/content)\/|from\s+['"](?:\.{1,2}\/)*T['"]|essay-content\.json['"]/
for (const abs of walk(join(ROOT, 'src/site'), /\.(tsx?|mjs|js)$/)) {
  const file = relative(ROOT, abs)
  readFileSync(abs, 'utf8').split('\n').forEach((l, i) => { if (LEGACY.test(l)) hits.push(`legacy import: ${file}:${i + 1} ${l.trim()}`) })
}

for (const h of hits) console.log(h)
process.exit(hits.length ? 1 : 0)
