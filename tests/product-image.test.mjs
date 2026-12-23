import assert from 'node:assert/strict'
import test from 'node:test'
import { build } from 'esbuild'

const result = await build({ entryPoints: ['src/utils/productImage.ts'], bundle: true, platform: 'node', format: 'esm', write: false })
const { getProductImageUrl, heroThumbnail } = await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`)

test('prefers original artwork over device-framed and promotional images', () => {
  assert.equal(getProductImageUrl({
    rawImageUrl: 'original.png',
    fallbackImageUrl: 'framed.png',
    heroFile: { previewUrl: 'hero-preview.png', url: 'hero.png' },
    garminImageUrl: 'garmin.png',
    imageUrl: 'image.png',
  }), 'original.png')
})

test('retains image fallbacks when original artwork is unavailable', () => {
  assert.equal(getProductImageUrl({ rawImageUrl: '', fallbackImageUrl: 'fallback.png' }), 'fallback.png')
  assert.equal(getProductImageUrl({ heroFile: { previewUrl: 'preview.png', url: 'hero.png' } }), 'preview.png')
  assert.equal(getProductImageUrl({ heroFile: { url: 'hero.png' } }), 'hero.png')
  assert.equal(getProductImageUrl({ garminImageUrl: 'garmin.png' }), 'garmin.png')
  assert.equal(getProductImageUrl({ imageUrl: 'image.png' }), 'image.png')
  assert.equal(getProductImageUrl(null), '')
  assert.equal(getProductImageUrl(), '')
})

test('list thumbnails only rewrite canonical Wristo Hero originals once', () => {
  const root = 'https://cdn.wristo.io/hero/'
  for (const path of ['old-id.png', 'id/original.jpg', 'id/original.webp']) {
    const url = root + path
    assert.equal(heroThumbnail(url), url + '.w400.webp')
    assert.equal(heroThumbnail(heroThumbnail(url)), url + '.w400.webp')
    assert.equal(getProductImageUrl({ rawImageUrl: url }), url)
  }
  for (const url of [root + 'id/medium.png', root + 'old.png?Signature=a', 'https://other.io/hero/x.png', '']) {
    assert.equal(heroThumbnail(url), url)
  }
})

test('product raw and screenshot originals use WebP, preserving GIFs and signed paths', () => {
  const root = 'https://cdn.wristo.io/'
  for (const key of ['products/123/raw.png', 'products/456/raw-' + 'f'.repeat(64) + '.png', 'screenshot/abc-123.png']) {
    assert.equal(heroThumbnail(root + key), root + key + '.w400.webp')
  }
  for (const key of ['products/123/raw.gif', 'products/123/raw.png?token=x', 'products/123/covers/384-x.webp']) {
    assert.equal(heroThumbnail(root + key), root + key)
  }
})

test('legacy catalog images retain their original URL as fallback', () => {
  for (const src of ['raw/ab-c.png', 'general/ab/original.jpg', 'design/abc/original.png']) {
    const url = 'https://cdn.wristo.io/' + src
    assert.equal(heroThumbnail(url), url + '.w400.webp')
  }
  const old = 'https://files.garminface.com/background_de2e10683b.png'
  assert.equal(heroThumbnail(old), 'https://cdn.wristo.io/products/108286/background_de2e10683b.png.w400.webp')
  assert.equal(getProductImageUrl({ rawImageUrl: old }), old)
})
