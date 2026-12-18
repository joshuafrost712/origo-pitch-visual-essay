// W-01 criteria 5, 10 and 11: the copy scan on invented fixtures. Run: node --test tools/copy-scan.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync, execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync, appendFileSync, cpSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { materialize } from '../tests/lib/copy-fixture.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const SCAN = join(root, 'tools', 'copy-scan.mjs')
const tmp = () => mkdtempSync(join(tmpdir(), 'copy-scan-'))

function fixture() {
  const f = materialize(tmp())
  const run = (args, { env = {}, cwd } = {}) => {
    const r = spawnSync('node', [SCAN, ...args], { encoding: 'utf8', cwd, env: { ...process.env, ORIGO_COPY_RULES: f.rules, ORIGO_REPO: f.repo, ...env } })
    return { code: r.status, out: r.stdout + r.stderr }
  }
  const deck = (opts) => run(['--deck', f.pages, '--figures', f.figures], opts)
  const page = (name) => join(f.pages, `${name}.md`)
  const add = (name, text) => appendFileSync(page(name), `\n${text}\n`)
  const edit = (name, a, b) => writeFileSync(page(name), readFileSync(page(name), 'utf8').replace(a, b))
  const rules = (fn) => { const r = JSON.parse(readFileSync(f.rules, 'utf8')); fn(r); writeFileSync(f.rules, JSON.stringify(r)) }
  return { ...f, run, deck, add, edit, rules, page }
}

test('the clean fixture deck passes and prints its counts', () => {
  const f = fixture()
  const r = f.deck()
  assert.equal(r.code, 0, r.out)
  assert.match(r.out, /^blocks: 18$/m)
  assert.match(r.out, /^hero headline: 6 words$/m)
  assert.match(r.out, /^screens 1-2 words: \d+$/m)
  assert.match(r.out, /^pending blocks: 1$/m)
  assert.match(r.out, /^pending: home\.proof\.pending \(W-07\)$/m)
  assert.match(r.out, /^human check: fixture human check$/m)
  assert.match(r.out, /^hits: 0$/m)
})

test('no rules file: exit 2, "rules file not found", whether unset or missing', () => {
  const f = fixture()
  for (const env of [{ ORIGO_COPY_RULES: '' }, { ORIGO_COPY_RULES: join(f.out, 'nope.json') }]) {
    const r = f.deck({ env })
    assert.equal(r.code, 2)
    assert.match(r.out, /rules file not found/)
  }
})

test('blocklist: a hit names the block and rule, never the term; an allowed name is no hit', () => {
  const f = fixture()
  f.add('about', '<!-- id: about.leak -->\nA zzblocked name.')
  const r = f.deck()
  assert.equal(r.code, 1)
  assert.match(r.out, /blocklist hit: about\.leak \(rule 0\)/)
  assert.doesNotMatch(r.out, /zzblocked/)
  assert.doesNotMatch(r.out, /home\.gift\.line/)
})

test('blocklist allow_text: a term inside its exact allowed sentence is no hit; anywhere else it is', () => {
  const ok = fixture()
  ok.add('about', '<!-- id: about.credit -->\nSource: lists at zzcredited, 1 May')
  assert.equal(ok.deck().code, 0)
  const bad = fixture()
  bad.add('about', '<!-- id: about.credit -->\nSource: lists at zzcredited, 2 May')
  const r = bad.deck()
  assert.equal(r.code, 1)
  assert.match(r.out, /blocklist hit: about\.credit \(rule 5\)/)
  const both = fixture()
  both.add('about', '<!-- id: about.credit -->\nSource: lists at zzcredited, 1 May. And zzcredited again.')
  const r2 = both.deck()
  assert.equal(r2.code, 1, 'the allowed sentence must not excuse the term elsewhere in the same block')
  assert.match(r2.out, /blocklist hit: about\.credit \(rule 5\)/)
})

test('retired: three variants each hit one pattern family', () => {
  for (const v of ['zzstay zzfree', 'zzstays zzfree', 'zzkeeping it zzfree for zztranslation']) {
    const f = fixture()
    f.add('roadmap', `<!-- id: roadmap.old -->\nIt will ${v}.`)
    const r = f.deck()
    assert.equal(r.code, 1, v)
    assert.match(r.out, /retired line: roadmap\.old \(zz-free\)/, v)
  }
})

test('insider terms: hit on home and site blocks, not on inner pages', () => {
  const f = fixture()
  f.add('home', '<!-- id: home.term -->\nA zzterm here.')
  f.add('site', '<!-- id: site.term -->\nA zzterm in the footer.')
  f.add('about', '<!-- id: about.term -->\nA zzterm, explained here.')
  const r = f.deck()
  assert.match(r.out, /insider term on home: home\.term/)
  assert.match(r.out, /insider term on home: site\.term/)
  assert.doesNotMatch(r.out, /about\.term/)
})

test('matcher traps: Greek letter before a space, diacritic, no-break space, en dash, combining mark', () => {
  const cases = [
    ['home', 'home.t1', 'zzσ above the line', /insider term on home: home\.t1/],
    ['home', 'home.t2', 'the zzē form', /insider term on home: home\.t2/],
    ['home', 'home.t3', 'a zz term here', /insider term on home: home\.t3/],
    ['about', 'about.t4', 'the zz–nida list', /blocklist hit: about\.t4/],
    ['home', 'home.t5', 'a zztérm here', /insider term on home: home\.t5/],
  ]
  for (const [pg, id, text, want] of cases) {
    const f = fixture()
    f.add(pg, `<!-- id: ${id} -->\n${text}`)
    const r = f.deck()
    assert.equal(r.code, 1, text)
    assert.match(r.out, want, text)
  }
})

test('ids: duplicate, bad grammar, a page with no blocks, a missing page', () => {
  let f = fixture()
  f.add('about', '<!-- id: about.body -->\nAgain.')
  assert.match(f.deck().out, /duplicate id: about\.body/)
  f = fixture()
  f.add('about', '<!-- id: home.wrong-page -->\nMisplaced.')
  assert.match(f.deck().out, /bad id: home\.wrong-page/)
  f = fixture()
  writeFileSync(f.page('contact'), '# Empty\n')
  assert.match(f.deck().out, /no blocks: contact\.md/)
  f = fixture()
  rmSync(f.page('voices'))
  assert.match(f.deck().out, /missing page: voices\.md/)
})

test('blocklist reads link targets too', () => {
  const f = fixture()
  f.add('about', '<!-- id: about.link -->\n[a clean label](https://example.invalid/zzblocked/)')
  assert.match(f.deck().out, /blocklist hit: about\.link/)
})

test('figures: an unknown fig id is a hit', () => {
  const f = fixture()
  f.add('about', '<!-- id: about.n fig: fx-nope -->\nAbout 3 things.')
  assert.match(f.deck().out, /unknown figure: fx-nope in about\.n/)
})

test('verbatim: a working-tree endorsement, a pinned paragraph, and an untagged rewrite', () => {
  let f = fixture()
  f.edit('voices', 'quoted exactly as written', 'quoted nearly as written')
  assert.match(f.deck().out, /verbatim mismatch: voices\.quote/)
  f = fixture()
  f.edit('story', 'never retyped', 'never rewritten')
  assert.match(f.deck().out, /verbatim mismatch: story\.para/)
  f = fixture()
  f.edit('story', ` verbatim: essay-content.json@${f.sha}#fx-para-1.text`, '')
  assert.match(f.deck().out, /missing verbatim: fx-para-1 \(story\)/)
  f = fixture()
  // A pinned tag reads the commit, not the working tree: editing the file after the commit changes nothing.
  writeFileSync(join(f.repo, 'src/content/essay-content.json'), '{"sections":[]}')
  assert.equal(f.deck().code, 0)
  f = fixture()
  const r = f.deck({ env: { ORIGO_REPO: '' } })
  assert.equal(r.code, 2)
  assert.match(r.out, /ORIGO_REPO not set/)
})

test('hero headline: too long, and missing', () => {
  let f = fixture()
  f.edit('home', 'A fixture library of invented words', 'A fixture library of invented words that runs on far past ten')
  assert.match(f.deck().out, /hero headline too long: 12 words/)
  f = fixture()
  f.edit('home', 'id: home.hero.headline', 'id: home.hero.title')
  assert.match(f.deck().out, /missing block: home\.hero\.headline/)
})

test('provisional, tag policy: untagged inner fails, tagged inner passes, tagged home fails', () => {
  let f = fixture()
  assert.equal(f.deck().code, 0) // story.rarity is tagged
  f.add('about', '<!-- id: about.fig -->\nScored 4.2zzσ.')
  assert.match(f.deck().out, /unflagged rarity figure: about\.fig/)
  f = fixture()
  f.add('home', '<!-- id: home.fig provisional: rarity -->\nScored 4.2zzσ.')
  assert.match(f.deck().out, /rarity figure on home: home\.fig/)
  f = fixture()
  f.add('site', '<!-- id: site.fig provisional: rarity -->\nScored 4.2zzσ.')
  assert.match(f.deck().out, /rarity figure on home: site\.fig/)
})

test('provisional, ban policy (W-01/7): even a tagged inner figure fails', () => {
  const f = fixture()
  f.rules((r) => { r.provisional_policy = 'ban' })
  const r = f.deck()
  assert.equal(r.code, 1)
  assert.match(r.out, /rarity figure banned \(W-01\/7\): story\.rarity/)
})

test('pending blocks are counted and listed, left out of the sums, and never a hit by themselves', () => {
  const f = fixture()
  const base = Number(/screens 1-2 words: (\d+)/.exec(f.deck().out)[1])
  f.edit('home', 'A pending zz block, counted and listed, never summed.', Array(400).fill('word').join(' '))
  const r = f.deck()
  assert.equal(r.code, 0, r.out)
  assert.equal(Number(/screens 1-2 words: (\d+)/.exec(r.out)[1]), base)
  // but a pending block is still scanned against every list
  f.edit('home', 'word word', 'zzblocked word')
  assert.match(f.deck().out, /blocklist hit: home\.proof\.pending/)
})

test('two screens: too long, out of order, a screen missing; home too long', () => {
  let f = fixture()
  f.edit('home', 'A gift buys a fixture.', Array(320).fill('word').join(' '))
  assert.match(f.deck().out, /two screens too long/)
  f = fixture()
  f.edit('home', '<!-- id: home.below.doors -->', '<!-- id: home.below.doors -->\n\n<!-- id: home.late screen: 1 -->\nLate.\n\n<!-- id: home.after -->')
  assert.match(f.deck().out, /screen block out of order: home\.late/)
  f = fixture()
  f.edit('home', 'id: home.hero.headline screen: 1', 'id: home.hero.headline screen: 2')
  assert.match(f.deck().out, /screen block out of order: home\.hero\.vision/)
  f = fixture()
  for (const id of ['home.proof.hours', 'home.proof.pending', 'home.gift.line']) f.edit('home', `id: ${id} screen: 2`, `id: ${id}`)
  assert.match(f.deck().out, /missing screen block: 2/)
  f = fixture()
  f.add('home', `<!-- id: home.long -->\n${Array(820).fill('word').join(' ')}`)
  assert.match(f.deck().out, /home too long/)
})

test('--dist: lists on visible text, legacy skipped, provisional only inside the marked element, require ids', () => {
  const f = fixture()
  const d = join(f.out, 'dist')
  cpSync(join(root, 'tests/fixtures/copy-dist'), d, { recursive: true })
  let r = f.run(['--dist', d])
  assert.equal(r.code, 0, r.out) // script text and legacy/ are not visible copy
  r = f.run(['--dist', d, '--require'])
  assert.equal(r.code, 1)
  assert.match(r.out, /missing required: site\.footer\.credit in about\/index\.html/)
  assert.doesNotMatch(r.out, /index\.html.*working-name/)
  writeFileSync(join(d, 'about/x.html'), '<p>Loose 4.2zzσ figure</p><p>a zzterm inner</p>')
  writeFileSync(join(d, 'index.html'), readFileSync(join(d, 'index.html'), 'utf8').replace('A fixture home', 'A zzterm home'))
  r = f.run(['--dist', d])
  assert.match(r.out, /unflagged rarity figure: about\/x\.html/)
  assert.match(r.out, /insider term on home: index\.html/)
  assert.doesNotMatch(r.out, /insider term on home: about/)
})

function pushRepo() {
  const dir = tmp()
  const env = { ...process.env, GIT_AUTHOR_NAME: 'fx', GIT_AUTHOR_EMAIL: 'fx@example.invalid', GIT_COMMITTER_NAME: 'fx', GIT_COMMITTER_EMAIL: 'fx@example.invalid' }
  const g = (...a) => execFileSync('git', ['-C', dir, ...a], { env, encoding: 'utf8' }).trim()
  g('init', '-q')
  writeFileSync(join(dir, 'README.md'), 'base\n')
  g('add', '-A'); g('commit', '-q', '-m', 'base')
  const base = g('rev-parse', 'HEAD')
  const commit = (path, text, msg = 'change') => {
    mkdirSync(dirname(join(dir, path)), { recursive: true })
    writeFileSync(join(dir, path), text)
    g('add', '-A'); g('commit', '-q', '-m', msg)
  }
  return { dir, base, g, commit }
}

test('--diff: added lines, commit messages and paths; the term is never printed', () => {
  const f = fixture()
  const p = pushRepo()
  p.commit('tools/a.mjs', 'const x = 1\nconst y = "zzblocked"\n')
  let r = f.run(['--diff', `${p.base}..HEAD`], { cwd: p.dir })
  assert.equal(r.code, 1)
  assert.match(r.out, /rule term in pushed diff: blocklist in tools\/a\.mjs:2/)
  assert.doesNotMatch(r.out, /zzblocked/)
  const q = pushRepo()
  q.commit('notes.txt', 'clean\n', 'mention zzblocked in the message')
  r = f.run(['--diff', `${q.base}..HEAD`], { cwd: q.dir })
  assert.match(r.out, /rule term in pushed diff: blocklist in commit [0-9a-f]{12} message/)
  const s = pushRepo()
  s.commit('docs/zzblocked.txt', 'clean\n')
  r = f.run(['--diff', `${s.base}..HEAD`], { cwd: s.dir })
  assert.match(r.out, /rule term in pushed diff: blocklist in path docs\/zzblocked\.txt/)
  // added then removed in the range is still caught, commit by commit
  const t = pushRepo()
  t.commit('src/content/a.json', '"zzblocked"\n')
  t.commit('src/content/a.json', '"clean"\n')
  r = f.run(['--diff', `${t.base}..HEAD`], { cwd: t.dir })
  assert.match(r.out, /blocklist in src\/content\/a\.json:1/)
})

test('--diff: allow_paths, the copy-path refusal, and a tracked rules file', () => {
  const f = fixture()
  const p = pushRepo()
  p.commit('tools/b.mjs', 'const Zzgate = 1\n')
  p.commit('src/content/c.json', '"Zzgate"\n')
  let r = f.run(['--diff', `${p.base}..HEAD`], { cwd: p.dir })
  assert.doesNotMatch(r.out, /tools\/b\.mjs/)
  assert.match(r.out, /blocklist in src\/content\/c\.json:1/)
  f.rules((x) => { x.blocklist[3].allow_paths = ['src/'] })
  r = f.run(['--diff', `${p.base}..HEAD`], { cwd: p.dir })
  assert.equal(r.code, 2)
  assert.match(r.out, /allow_paths covers copy: rule 3/)
  const q = pushRepo()
  q.commit('config/copy-rules.json', '{}\n')
  q.commit('tests/fixtures/copy-rules.fixture.json', '{}\n')
  const f2 = fixture()
  r = f2.run(['--diff', `${q.base}..HEAD`], { cwd: q.dir })
  assert.match(r.out, /rule file tracked: config\/copy-rules\.json/)
  assert.doesNotMatch(r.out, /rule file tracked: tests\/fixtures/)
})

test('--text: per-family counts, zeros included, and file:line hits', () => {
  const f = fixture()
  const file = join(f.out, 'old.txt')
  writeFileSync(file, 'line one\nit will zzstay zzfree\nzzstays zzfree and zzfree for zztranslation\n')
  const r = f.run(['--text', file])
  assert.equal(r.code, 0)
  assert.match(r.out, /^retired hits: 3$/m)
  assert.match(r.out, /^family zz-free: 3$/m)
  assert.match(r.out, /^family zz-unused: 0$/m)
  assert.match(r.out, /old\.txt:2 zz-free/)
})

// W-03 Part A (A3): per-page word caps.
test('--deck: a page over its cap is a hit (page too long)', () => {
  const f = fixture()
  const pad = Array.from({ length: 1800 }, (_, i) => `zzpad${i}`).join(' ')
  f.add('story', `<!-- id: story.padding -->\n${pad}`)
  const r = f.deck()
  assert.match(r.out, /^page words: story \d+ of 1725$/m)
  assert.match(r.out, /page too long: story \d+ words/)
  assert.equal(r.code, 1)
})

test('--deck: every page in PAGES has a cap, and fig.alt blocks are not counted', async () => {
  const { LIMITS, PAGES } = await import('./copy-scan.mjs')
  for (const p of PAGES) assert.ok(LIMITS.pages[p] != null, `no cap: ${p}`)
  const f = fixture()
  const pad = Array.from({ length: 1800 }, (_, i) => `zzalt${i}`).join(' ')
  f.add('story', `<!-- id: story.x.fig.alt -->\n${pad}`)
  assert.doesNotMatch(f.deck().out, /page too long: story/)
})
