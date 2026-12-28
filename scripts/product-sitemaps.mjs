import { writeFile } from 'node:fs/promises'
import path from 'node:path'

const xml = '<?xml version="1.0" encoding="UTF-8"?>\n'
const namespace = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'
const escapeXml = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

// Keep the canonical English /app path. Every alternate must have actual copy.
export async function writeSitemaps(dir, origin, routes, reviewed, locales) {
  const files = []
  const english = new Set(routes.filter(route => /^\/app\/[1-9]\d*$/.test(route)))
  const products = reviewed.map(({ id }) => '/app/' + id)
  if (new Set(products).size !== reviewed.length || products.some(path => !english.has(path))) {
    throw Error('Alternate without a unique public English product')
  }
  async function group(key, paths) {
    const unique = [...new Set(paths)].sort()
    for (let offset = 0; offset < unique.length; offset += 40000) {
      const filename = 'sitemap-' + key + (offset ? '-' + (offset / 40000 + 1) : '') + '.xml'
      const body = unique.slice(offset, offset + 40000)
        .map(route => '  <url><loc>' + escapeXml(origin + route) + '</loc></url>').join('\n')
      const result = xml + '<urlset ' + namespace + '>\n' + body + '\n</urlset>\n'
      if (Buffer.byteLength(result) > 50 * 1024 * 1024) throw Error('Sitemap too large ' + filename)
      await writeFile(path.join(dir, filename), result)
      files.push(filename)
    }
  }
  await group('pages', routes.filter(route => !english.has(route)))
  await group('faces-en', [...english])
  for (const lang of locales) {
    if (lang !== 'en') await group('faces-' + lang, products.map(route => '/' + lang + route))
  }
  const index = files.map(file => '  <sitemap><loc>' + escapeXml(origin + '/' + file) + '</loc></sitemap>').join('\n')
  await writeFile(path.join(dir, 'sitemap.xml'), xml + '<sitemapindex ' + namespace + '>\n' + index + '\n</sitemapindex>\n')
  return files
}
