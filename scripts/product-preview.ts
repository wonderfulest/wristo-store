import { webFacePrice } from '../src/utils/watchFacePrice.js'
import { loadEditorial, matchesFace } from '../src/utils/editorial.js'
import { productCard } from '../src/utils/productCard.js'
import { localizeProduct } from '../src/utils/productLocalization.js'

const escapeHtml = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
  .replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&#39;')

export async function productPreview(request: Request, load = fetch) {
  if (!['GET', 'HEAD'].includes(request.method)) return
  const url = new URL(request.url)
  const match = /^\/(?:(en|de|es|fr|it|pt-br|nl|pl|sv|da|cs|zh|ja|ko)\/)?app\/([1-9]\d{0,17})\/?$/.exec(url.pathname)
  if (!match) return
  const [, locale, id] = match
  const path = url.pathname.replace(/\/$/, '')
  const canonical = 'https://www.wristo.io' + path
  try {
    // Fetch only the neutral build shell, never forward user cookies or query strings.
    const options = { signal: AbortSignal.timeout(3500), redirect: 'error' as const }
    const [shell, result, editorial] = await Promise.all([
      load(new URL('/app.html', url), options).then(res => res.ok ? res.text() : null),
      load('https://api.wristo.io/api/public/products/app/' + id + '?populate=image', options)
        .then(res => res.ok ? res.json() : null),
      !locale || locale === 'en' ? loadEditorial(id, url.origin, load) : undefined,
    ])
    const product = result?.data
    if (!shell?.includes('property="og:title"') || String(product?.appId) !== id ||
        !product.name?.trim() || product.publiclyVisible === false || product.isDeleted) return
    const localized = localizeProduct(product, locale || 'en')
    const copy = matchesFace(editorial, localized)
    const card = productCard(localized)
    if (copy) {
      card.title = copy.title
      card.description = copy.description
    }
    const fields: Record<string, string | undefined> = {
      description: card.description, 'og:url': canonical,
      'og:title': card.title, 'twitter:title': card.title,
      'og:description': card.description, 'twitter:description': card.description,
      'og:image': card.image, 'twitter:image': card.image,
    }
    const schema = JSON.stringify({
      '@context': 'https://schema.org', '@type': 'Product', sku: id, url: canonical,
      name: localized.name, description: card.description, image: card.image,
      offers: typeof product.price === 'number' && product.price >= 0 ? {
        '@type': 'Offer', url: canonical, priceCurrency: 'USD', price: webFacePrice(product.price).toFixed(2),
      } : undefined,
    }).replace(/</g, '\\u003c')
    const html = shell.replace(/<title>[^<]*<\/title>/, () => '<title>' + escapeHtml(card.title) + '</title>')
      .replace(/<link rel="canonical"[^>]*>|<meta property="og:url"[^>]*>/g, '')
      .replace('</head>', () => `<link rel="canonical" href="${canonical}"><meta property="og:url" content="${canonical}">
        <script type="application/ld+json" data-seo-jsonld="true">${schema}</script></head>`)
      .replace(/(<meta (?:property|name)="([^"]+)" content=")[^"]*"/g,
        (tag, prefix, key) => fields[key] ? prefix + escapeHtml(fields[key]!) + '"' : tag)
      .replace('<div id="app"></div>', () => copy
        ? '<div id="app"><h1>' + escapeHtml(copy.name) + '</h1><p>' + escapeHtml(copy.body) + '</p></div>'
        : '<div id="app"></div>')
    return new Response(request.method === 'HEAD' ? null : html, { headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=0, must-revalidate',
      'Vercel-CDN-Cache-Control': 'public, s-maxage=300, stale-while-revalidate=60',
    } })
  } catch {
    // Leave the existing SPA rewrite in place on API errors or timeouts.
    return
  }
}
