import type { HeroFile } from '../types/product.js'

export interface ProductImageSource {
  fallbackImageUrl?: string | null
  heroFile?: HeroFile | null
  garminImageUrl?: string | null
  rawImageUrl?: string | null
  imageUrl?: string | null
}

export const getProductImageUrl = (product?: ProductImageSource | null): string => {
  return (
    product?.rawImageUrl ||
    product?.fallbackImageUrl ||
    product?.heroFile?.previewUrl ||
    product?.heroFile?.url ||
    product?.garminImageUrl ||
    product?.imageUrl ||
    ''
  )
}

// Match backfill-hero-webp.py exactly. Leave signed URLs, animations and other CDNs alone.
const cdn = 'https://cdn.wristo.io/'
const thumbnailSources = [
  /^hero\/(?:[\w.-]+|[\w.-]+\/original)\.(?:png|jpe?g|webp)$/i,
  /^products\/\d+\/raw(?:-[a-f0-9]{64})?\.png$/,
  /^(?:general|design)\/[a-f0-9]+\/original\.(?:png|jpg)$/,
  /^raw\/[a-f0-9-]+\.png$/,
  /^screenshot\/[a-f0-9-]+\.png$/,
]

const legacyThumbnails = new Map([
  ['https://files.garminface.com/background_de2e10683b.png', cdn + 'products/108286/background_de2e10683b.png.w400.webp'],
  ['https://files.garminface.com/background_71b92b2d4f.png', cdn + 'products/108174/background_71b92b2d4f.png.w400.webp'],
])

export function heroThumbnail(src: string): string {
  if (!src.startsWith(cdn)) return legacyThumbnails.get(src) ?? src
  if (src.endsWith('.w400.webp')) return src
  const key = src.slice(cdn.length)
  return thumbnailSources.some(pattern => pattern.test(key)) ? src + '.w400.webp' : src
}
