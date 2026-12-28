import { loadEditorial, matchesFace, localPath, type Editorial } from '../src/utils/editorial.js'
import { productSearch, canIndexFace } from '../src/utils/productSearch.js'
import { localizeProduct } from '../src/utils/productLocalization.js'
import { faceLocales, faceLanguage } from '../src/content/watch-faces/words.js'

import { galleryWithAlt } from '../src/utils/faceAlt.js'
import { createProductGalleryItems } from '../src/utils/productGallery.js'
import type { ProductImageVO } from '../src/types/product.js'

const escapeHtml = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
  .replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&#39;')
const pathPattern = new RegExp('^/(?:(' + faceLocales.join('|') + ')/)?app/([1-9]\\d{0,17})/?$')

function article(copy: Editorial, image?: string, photos: ProductImageVO[] = []) {
  const e = escapeHtml
  const heading = '<h1>' + e(copy.name) + '</h1><p>' + e(copy.body) + '</p>'
  const s = copy.section
  if (!s) return heading
  const gallery = createProductGalleryItems(galleryWithAlt(photos.filter(x => x.isActive !== 0), copy), image, s.alt)
    .filter(item => item.kind === 'share' && /^https:\/\/[^/\s@]+\//i.test(item.url))
  const h = s.headings
  const link = (href: string, text: string) => '<a href="' + e(href) + '">' + e(text) + '</a>'
  return [
    '<main class="face-first-view" lang="' + s.locale + '">',
    '<nav>' + link(localPath(s.locale, '/'), 'Wristo') + '</nav>',
    image ? '<img width="320" height="320" src="' + e(image) + '" alt="' + e(s.alt) + '">' : '',
    heading,
    gallery.length ? '<div class="face-previews">' + gallery.map(item => '<img loading="lazy" width="84" height="84" src="' + e(item.url) + '" alt="' + e(item.alt) + '">').join('') + '</div>' : '',
    '<h2>' + e(h.details) + '</h2><dl>',
    ...s.features.map(f => '<dt>' + e(f.label) + '</dt><dd>' + e(f.text) + '</dd>'),
    '</dl><h2>' + e(h.wear) + '</h2>',
    ...s.scenes.map(scene => '<p>' + e(scene) + '</p>'),
    '<section id="faq"><h2>' + e(h.faq) + '</h2>',
    ...s.questions.map(q => '<details><summary>' + e(q.question) + '</summary><p>' + e(q.answer) + '</p></details>'),
    '</section><h2>' + e(h.similar) + '</h2><ul>',
    ...s.related.map(item => '<li>' + link(item.href, item.name) + '<p>' + e(item.summary) + '</p></li>'),
    '</ul><nav>' + s.links.map(x => link(x.href, x.text)).join(' · ') + '</nav></main>',
  ].join('')
}

export async function productPreview(request: Request, load = fetch) {
  if (!['GET', 'HEAD'].includes(request.method)) return
  const url = new URL(request.url)
  const match = pathPattern.exec(url.pathname)
  if (!match) return
  const [, lang, id] = match
  const locale = faceLanguage(lang)
  const origin = 'https://www.wristo.io'
  try {
    // Fetch only the neutral build shell and public data. Never forward cookies or query strings.
    const options = { signal: AbortSignal.timeout(4500), redirect: 'error' as const }
    const [shell, result, record] = await Promise.all([
      load(new URL('/app.html', url), options).then(res => res.ok ? res.text() : null),
      load('https://api.wristo.io/api/public/products/app/' + id + '?populate=image,devices', options)
        .then(res => res.ok ? res.json() : null),
      loadEditorial(id, url.origin, load),
    ])
    const product = result?.data
    if (!shell?.includes('property="og:title"') || String(product?.appId) !== id ||
        !product.name?.trim() || !canIndexFace(product)) return
    const copy = matchesFace(record, product, locale)
    const card = productSearch(localizeProduct(product, locale), url.pathname, origin, copy)
    const canonical = origin + card.path
    const fields: Record<string, string | undefined> = {
      description: card.description, 'og:url': canonical, 'og:type': 'product',
      'og:title': card.title, 'twitter:title': card.title,
      'og:description': card.description, 'twitter:description': card.description,
      'og:image': card.image, 'twitter:image': card.image,
    }
    const head = [
      '<link rel="canonical" href="' + canonical + '"><meta property="og:url" content="' + canonical + '">',
      ...(card.alternates || []).map(({lang, href}) =>
        '<link rel="alternate" data-seo-alternate="true" hreflang="' + lang + '" href="' + origin + href + '">'),
      card.imageAlt ? '<meta property="og:image:alt" content="' + escapeHtml(card.imageAlt) + '">' +
        '<meta name="twitter:image:alt" content="' + escapeHtml(card.imageAlt) + '">' : '',
      ...card.jsonLd.map(schema => '<script type="application/ld+json" data-seo-jsonld="true">' +
        JSON.stringify(schema).replace(/</g, '\\u003c') + '</script>'),
    ].join('\n')
    const html = shell.replace(/<html lang="[^"]*"/, '<html lang="' + locale + '"')
      .replace(/<title>[^<]*<\/title>/, () => '<title>' + escapeHtml(card.title) + '</title>')
      .replace(/<link rel="canonical"[^>]*>|<meta property="og:url"[^>]*>/g, '')
      .replace(/(<meta (?:property|name)="([^"]+)" content=")[^"]*"/g,
        (tag, prefix, key) => fields[key] ? prefix + escapeHtml(fields[key]!) + '"' : tag)
      .replace('</head>', () => head + '</head>')
      .replace('<div id="app"></div>', () => '<div id="app">' + (copy ? article(copy, card.image, product.productImages || []) : '') + '</div>')
    return new Response(request.method === 'HEAD' ? null : html, { headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Language': locale,
      'Cache-Control': 'public, max-age=0, must-revalidate',
      'Vercel-CDN-Cache-Control': 'public, s-maxage=300, stale-while-revalidate=60',
    } })
  } catch {
    return
  }
}
