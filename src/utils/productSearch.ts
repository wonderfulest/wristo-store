import type { ProductVO } from '../types/product.js'
import type { Editorial } from './editorial.js'
import { productCard } from './productCard.js'
import { webFacePrice } from './watchFacePrice.js'

export function canonicalProductPath(path: string) {
  return path.replace(/^\/en\/app\//, '/app/').replace(/\/$/, '')
}

export function canIndexFace(product: Partial<ProductVO>) {
  return Number(product.publiclyVisible ?? 1) === 1 && !product.isDeleted && Number(product.isActive ?? 1) === 1 &&
    product.storeVisibility !== 'HIDDEN' && !product.gameKey
}

// Both renderers consume this object. Only the current public product can supply
// the price, availability or device list, even during a snapshot replay.
export function productSearch(product: ProductVO, path: string, origin: string, copy?: Editorial) {
  const page = canonicalProductPath(path)
  const url = origin + page
  const card = productCard(product)
  const section = copy?.section
  const title = copy?.title || card.title
  const description = copy?.description || card.description
  const context = 'https://schema.org'
  const indexable = canIndexFace(product)
  const price = Number.isFinite(product.price) && product.price >= 0 ? webFacePrice(product.price).toFixed(2) : undefined
  const jsonLd: Record<string, unknown>[] = [{
    '@context': context, '@type': 'Product', '@id': url + '#product',
    name: product.name.trim(), sku: String(product.appId), description, url,
    image: card.image, category: 'Garmin Watch Face',
    offers: price !== undefined ? {
      '@type': 'Offer', url, priceCurrency: 'USD', price,
    } : undefined,
    additionalProperty: section?.features.map(f => ({ '@type': 'PropertyValue', name: f.label, value: f.text })),
    isRelatedTo: section?.related.map(x => ({ '@id': origin + x.href + '#product' })),
  }]
  if (section) {
    const home = section.locale === 'en' ? '/' : '/' + section.locale
    jsonLd.push({
      '@context': context, '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Wristo', item: origin + home },
        { '@type': 'ListItem', position: 2, name: product.name.trim(), item: url },
      ],
    }, {
      '@context': context, '@type': 'FAQPage', '@id': url + '#faq', inLanguage: section.locale,
      mainEntity: section.questions.map(q => ({
        '@type': 'Question', name: q.question, acceptedAnswer: { '@type': 'Answer', text: q.answer },
      })),
    })
  }
  return { title, description, image: card.image, imageAlt: section?.alt, type: 'product' as const,
    path: page, noindex: !indexable, alternates: indexable ? section?.alternates : undefined, jsonLd: indexable ? jsonLd : [] }
}
