import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { build } from 'esbuild'
import { writeEditorial } from '../scripts/editorial.mjs'

const bundle = await build({ entryPoints: ['src/utils/editorial.ts'], bundle: true, write: false, format: 'esm' })
const { loadEditorial, matchesFace } = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const reviewed = {
  appId: 102638, name: 'D1', designId: 'ic1d50clxkcnkjxtil7omi4t',
  garminImageUrl: 'https://cdn.wristo.io/products/102638/hero.png',
}
const standalone = { ...reviewed, appId: 2000001, name: 'Northern Sun', designId: 'sun' }
const copy = card => ({
  id: card.appId, name: card.name, designId: card.designId, image: card.garminImageUrl,
  title: card.name + ' – Two rows of time', description: 'A short summary for ' + card.name + '.',
  body: 'Separate lines for the hour and minute leave a narrow column for the date.',
})

async function fixture(t, rows) {
  const dir = await mkdtemp(path.join(tmpdir(), 'store-editorial-'))
  const original = process.env.WRISTO_SEO_COPY
  t.after(async () => {
    if (original === undefined) delete process.env.WRISTO_SEO_COPY
    else process.env.WRISTO_SEO_COPY = original
    await rm(dir, { recursive: true, force: true })
  })
  if (rows) {
    process.env.WRISTO_SEO_COPY = path.join(dir, 'copy.json')
    await writeFile(process.env.WRISTO_SEO_COPY, JSON.stringify(Object.fromEntries(rows.map(x => [x.id, x]))))
  } else delete process.env.WRISTO_SEO_COPY
  const read = card => loadEditorial(String(card.appId), 'https://example.org', async url =>
    new Response(await readFile(path.join(dir, url.pathname)), { headers: { 'Content-Type': 'application/json' } }))
  return { dir, read }
}

test('a sparse library emits every two-digit JSON endpoint and clears obsolete entries on rebuild', async t => {
  const { dir, read } = await fixture(t)
  await writeEditorial(dir, [reviewed])
  assert.equal((await readdir(path.join(dir, 'face-copy'))).length, 100)
  assert.deepEqual(JSON.parse(await readFile(path.join(dir, 'face-copy/01.json'), 'utf8')), {})
  assert.ok(matchesFace(await read(reviewed), reviewed)?.section)
  await writeEditorial(dir, [])
  assert.equal(await read(reviewed), undefined)
})

test('design-bound English copy survives a multilingual review without replacing its guide or translations', async t => {
  const { dir, read } = await fixture(t, [copy(reviewed), copy(standalone)])
  const translated = await writeEditorial(dir, [reviewed, standalone])
  assert.deepEqual(translated.map(x => x.id), [reviewed.appId])
  const record = await read(reviewed)
  const en = matchesFace(record, reviewed)
  assert.equal(en.title, copy(reviewed).title)
  assert.equal(en.description, copy(reviewed).description)
  assert.equal(en.body, copy(reviewed).body)
  assert.ok(en.section?.questions.length)
  const de = matchesFace(record, reviewed, 'de')
  assert.equal(de.section.locale, 'de')
  assert.notEqual(de.body, en.body)
  const single = await read(standalone)
  assert.equal(matchesFace(single, standalone).body, copy(standalone).body)
  assert.equal(matchesFace(single, standalone, 'de'), undefined)
  assert.equal(matchesFace(single, { ...standalone, designId: 'new' }), undefined)
})

test('an empty, mismatched or malformed explicit English snapshot fails the build', async t => {
  const { dir } = await fixture(t, [])
  for (const input of [{}, { 2000001: { ...copy(standalone), image: 'stale' } },
    { 2000001: { ...copy(standalone), designId: 'changed' } },
    { 2000001: { ...copy(standalone), body: '   ' } }]) {
    await writeFile(process.env.WRISTO_SEO_COPY, JSON.stringify(input))
    await assert.rejects(writeEditorial(dir, [standalone]), /copy|snapshot/i)
  }
})

test('a non-empty catalog cannot silently ship without any matching content', async t => {
  const { dir } = await fixture(t)
  await assert.rejects(writeEditorial(dir, [standalone]), /no .*copy|no .*content/i)
})

test('a design-bound entry cannot silently drop out of a build with other valid content', async t => {
  const { dir } = await fixture(t, [copy(reviewed), copy(standalone)])
  await assert.rejects(writeEditorial(dir, [reviewed]), /2000001/)
  await assert.rejects(writeEditorial(dir, [reviewed, { ...standalone, publiclyVisible: false }]), /2000001/)
})

test('HTML fallbacks and invalid JSON do not replace product metadata', async () => {
  for (const [mime, body] of [['text/html', '<html>app</html>'], ['application/json', '<html>app</html>']]) {
    const record = await loadEditorial('7', 'https://example.org', async url => {
      assert.equal(url.pathname, '/face-copy/07.json')
      return new Response(body, { status: 200, headers: { 'Content-Type': mime } })
    })
    assert.equal(record, undefined)
  }
})

test('legacy fallback cannot override a reviewed design or leak into another language', async t => {
  const rows = [reviewed, standalone].map(card => {
    const { designId, ...row } = copy(card)
    return row
  })
  const { dir, read } = await fixture(t, rows)
  await writeEditorial(dir, [reviewed, standalone])
  assert.notEqual(matchesFace(await read(reviewed), reviewed).body, rows[0].body)
  assert.equal(matchesFace(await read(standalone), standalone).body, rows[1].body)
  assert.equal(matchesFace(await read(standalone), standalone, 'fr'), undefined)
})

test('pilot replay checks the requested copy against the actual HTML even if the rest of the catalog is pending', async t => {
  const { dir } = await fixture(t, [copy(reviewed)])
  const catalog = [standalone, reviewed]
  await writeEditorial(path.join(dir, 'dist'), catalog)
  await writeFile(path.join(dir, 'dist/app.html'), await readFile('index.html'))
  await writeFile(path.join(dir, '1.json'), JSON.stringify({
    code: 0, data: { list: catalog, pageNum: 1, pages: 1, total: 2 },
  }))
  for (const feed of ['hot','new']) await writeFile(path.join(dir, feed + '.json'), '{"code":0,"data":[]}')
  const check = (...args) => promisify(execFile)(process.execPath,
    [fileURLToPath(new URL('../scripts/check-editorial.mjs', import.meta.url)), ...args],
    { cwd: dir, env: { ...process.env, SEO_SNAPSHOT_DIR: dir } })
  await check('--snapshot-only')
  await assert.rejects(check(), /2000001/)
  await writeFile(path.join(dir, 'dist/face-copy/38.json'), '{}')
  await assert.rejects(check('--snapshot-only'), /102638/)
})
