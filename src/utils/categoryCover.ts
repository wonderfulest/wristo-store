import type { Series } from '@/types'

export function categoryCover(category: Series) {
  return category.hero?.url
    || category.image
    || category.banner?.url
    || category.representativeProduct?.rawImageUrl
    || category.representativeProduct?.heroFile?.url
    || category.representativeProduct?.garminImageUrl
    || null
}
