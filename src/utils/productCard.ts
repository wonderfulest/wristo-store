import type { ProductVO } from '../types/product.js'

function plainText(value: string) {
  return value.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/?(?:br|p|div|li|h[1-6])\b[^>]*>/gi, '\n')
    .replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*|__|`/g, '')
}

function summary(product: ProductVO, name: string) {
  const lines = plainText(product.description || '').split(/\r?\n/)
    .map(line => line.trim().replace(/\s+/g, ' '))
  // Some imported descriptions still carry the source template's face name.
  const heading = lines.find(Boolean)?.match(/^#+\s+(.+?)\s+(?:pet\s+)?watch face$/i)?.[1]
  const mismatched = heading && !heading.toLowerCase().includes(name.toLowerCase())
  const intro = !mismatched && lines.find(line => line.length >= 24 && line !== name &&
    !/^(?:[#•*-]|discover more|view this|open |unlock|bundle|visit |https?:)|wristo\.io|https?:\/\/|\$\d|:$|@/i.test(line) &&
    !/^(?:available data types|supported data types|how to |please |purchase |payment |installation )/i.test(line))
  if (intro) {
    const chars = Array.from(intro)
    if (chars.length <= 155) return intro
    const prefix = chars.slice(0, 154).join('')
    const boundary = prefix.lastIndexOf(' ')
    const cut = boundary >= 120 && /[a-z]/i.test(chars[154]) && /[a-z]$/i.test(prefix)
      ? prefix.slice(0, boundary) : prefix
    return cut.trimEnd() + '…'
  }
  const tags = [...new Set(product.tags?.filter(tag => tag.status === 1).map(tag => tag.name.trim()).filter(Boolean))]
  const details = tags.slice(0, 5).join(' · ')
  return details ? name + ' for Garmin — ' + details
    : 'Explore ' + name + ' on Wristo and check compatibility with your Garmin watch.'
}

export function productCard(product: ProductVO) {
  const name = product.name.trim()
  // Check each candidate separately so a Garmin thumbnail cannot hide the product preview.
  const candidates = [product.rawImageUrl, product.fallbackImageUrl,
    product.heroFile?.previewUrl, product.heroFile?.url, product.previewImageUrl, product.garminImageUrl,
    ...product.productImages?.filter(item => item.isActive !== 0).map(item => item.imageUrl) ?? []]
  const image = candidates.find(value => {
    if (!value || !/^https:\/\//i.test(value)) return false
    try {
      const url = new URL(value)
      return !url.username && !url.password
    } catch {
      return false
    }
  })
  return {
    title: name + ' Garmin Watch Face | Wristo',
    description: summary(product, name),
    image: image || undefined,
  }
}
