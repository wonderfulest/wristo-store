import { translator } from '../content/watch-faces/words.js'
import type { Editorial } from './editorial.js'
import type { ProductImageVO } from '../types/product.js'

function role(file: string) {
  if (/\baod\b|always[- ]?on/.test(file)) return 'aod'
  if (/^hero[- ]?(raw|resized|mask)\b|^raw\b|\boriginal-dials?\b/.test(file)) return 'face'
  if (/\b(dusk|night|evening)\b/.test(file)) return 'night'
  if (/\b(day|daylight|daytime)\b/.test(file)) return 'day'
  if (/\b(wrist|wear|lifestyle)\b/.test(file)) return 'wrist'
  if (/\b(overview|cover|poster)\b|介绍图片/.test(file)) return 'overview'
  if (/\b(data-fields|fields|settings)\b/.test(file)) return 'settings'
  if (/\b(colors?|themes?|palette)\b/.test(file)) return 'colors'
  if (/\b(comparison|multi-device)\b/.test(file)) return 'comparison'
  if (/\bdevice-front\b/.test(file)) return 'front'
  if (/\bdevice-tilted\b/.test(file)) return 'tilted'
  if (/\b(screen|display|simulator)\b/.test(file)) return 'screen'
  if (/\b(device|watch)\b|手表展示图/.test(file)) return 'device'
  return 'image'
}

function device(file: string) {
  const sized = file.match(/\b(venu|fenix)(\d)(\d{2})mm\b/)
  if (sized) return (sized[1] === 'venu' ? 'Venu' : 'fēnix') + ' ' + sized[2] + ' · ' + sized[3] + ' mm'
  const name = file.match(/\b(venu|vivoactive|fr|approach|fenix|descent)[- ]?(s?\d{1,3}s?|mk\d)(?:pro)?\b/)?.[0]
  if (!name) return
  const key = name.replace(/[- ]/g, '')
  const model = key.match(/^(venu|vivoactive|fr|approach|fenix|descent)(.+)$/)
  if (!model) return
  const brands: Record<string, string> = {
    venu: 'Venu', vivoactive: 'vívoactive', fr: 'Forerunner',
    approach: 'Approach', fenix: 'fēnix', descent: 'Descent',
  }
  return brands[model[1]] + ' ' + model[2].toUpperCase().replace(/PRO$/, ' Pro').replace(/^MK/, 'Mk')
}

// Gallery roles describe the image. Device names from mockup filenames are
// never treated as evidence that the product supports that device.
export function galleryWithAlt(images: ProductImageVO[], copy?: Editorial) {
  const guide = copy?.section
  if (!guide) return images
  const t = translator(guide.locale)
  const seen = new Map<string, number>()
  return images.map(image => {
    if (image.altText?.trim()) return image
    const file = (image.fileName || '').toLowerCase().replace(/_/g, '-')
    const model = device(file)
    const type = role(file)
    const label = model && type === 'image' ? 'device' : type
    const text = [guide.subject, t('media.' + label), model]
      .filter(Boolean).join(' · ')
    const count = (seen.get(text) || 0) + 1
    seen.set(text, count)
    return { ...image, altText: count === 1 && label !== 'image' ? text : text + ' ' + count }
  })
}
