#!/usr/bin/env node
// W-01: materialise the invented copy-scan fixture into a folder: a tiny git repo holding the
// fixture content files (so a pinned verbatim: tag can be read through `git show`), the deck and
// rules with {{SHA}} filled, and the figures file. Used by tools/copy-scan.test.mjs and the
// w01-* mutations.
//   node tests/lib/copy-fixture.mjs <out-dir>   prints shell assignments for the paths
import { mkdirSync, readdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const fx = join(root, 'tests', 'fixtures')

export function materialize(out) {
  const repo = join(out, 'repo')
  mkdirSync(join(repo, 'src', 'content'), { recursive: true })
  for (const f of readdirSync(join(fx, 'copy-source'))) copyFileSync(join(fx, 'copy-source', f), join(repo, 'src', 'content', f))
  const env = { ...process.env, GIT_AUTHOR_NAME: 'fx', GIT_AUTHOR_EMAIL: 'fx@example.invalid', GIT_COMMITTER_NAME: 'fx', GIT_COMMITTER_EMAIL: 'fx@example.invalid' }
  const g = (...a) => execFileSync('git', ['-C', repo, ...a], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  g('init', '-q')
  g('add', '-A')
  g('commit', '-q', '-m', 'fixture content')
  const sha = g('rev-parse', 'HEAD')
  const pages = join(out, 'pages')
  mkdirSync(pages, { recursive: true })
  for (const f of readdirSync(join(fx, 'copy-deck'))) {
    writeFileSync(join(pages, f), readFileSync(join(fx, 'copy-deck', f), 'utf8').replaceAll('{{SHA}}', sha))
  }
  const rules = join(out, 'rules.json')
  writeFileSync(rules, readFileSync(join(fx, 'copy-rules.fixture.json'), 'utf8').replaceAll('{{SHA}}', sha))
  const figures = join(out, 'figures.md')
  copyFileSync(join(fx, 'copy-figures.md'), figures)
  return { out, repo, sha, pages, rules, figures }
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const out = process.argv[2]
  if (!out) { console.error('usage: copy-fixture.mjs <out-dir>'); process.exit(2) }
  const m = materialize(out)
  const q = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`
  console.log(`FX_PAGES=${q(m.pages)}; FX_FIGURES=${q(m.figures)}; FX_SHA=${q(m.sha)}; FX_REPO=${q(m.repo)}; export ORIGO_COPY_RULES=${q(m.rules)}; export ORIGO_REPO=${q(m.repo)}`)
}
