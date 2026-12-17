import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { writeDeviceGuides } from '../scripts/device-guides.mjs'

test('device guides expose the same three products in HTML and schema', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'wristo-guides-'))
  t.after(() => rm(dir, { recursive: true }))
  const origin = 'https://www.wristo.io'
  const pages = await writeDeviceGuides(dir, origin, '')
  assert.equal(pages.length, 2)
  for (const { route, title } of pages) {
    const html = await readFile(join(dir, route), 'utf8')
    assert.ok(html.includes('rel="canonical" href="' + origin + route + '"'))
    assert.ok(html.includes('<h1>' + title + '</h1>'))
    const schema = JSON.parse(html.match(/application\/ld\+json">(.+?)<\/script>/)[1])
    assert.deepEqual(schema.itemListElement.map(i => i.url),
      [178844,177460,161195].map(id => origin + '/app/' + id))
    for (const item of schema.itemListElement) assert.ok(html.includes('href="' + new URL(item.url).pathname + '"'))
  }
})
