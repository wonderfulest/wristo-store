import { ref } from 'vue'
import type { ProductBaseVO } from '@/types'
import { getProductImageUrl, type ProductImageSource } from '@/utils/productImage'

type FaceInfo = Pick<ProductBaseVO, 'appId' | 'name' | 'names' | 'appLanguage'>
type Face = FaceInfo & { imageUrl: string }
type Shelf = 'saved' | 'recent'
const key = (shelf: Shelf) => 'wristo.faces.' + shelf

function read(shelf: Shelf): Face[] {
  try {
    const list = JSON.parse(localStorage.getItem(key(shelf)) || '[]')
    return Array.isArray(list) ? list.filter(face => Number.isSafeInteger(face?.appId) && typeof face.name === 'string') : []
  } catch { return [] }
}

export const library = { saved: ref(read('saved')), recent: ref(read('recent')) }

function write(shelf: Shelf, faces: Face[]) {
  library[shelf].value = faces
  try { localStorage.setItem(key(shelf), JSON.stringify(faces)) } catch { /* Session only */ }
}

export function removeFace(shelf: Shelf, id: number) {
  write(shelf, library[shelf].value.filter(face => face.appId !== id))
}

export function rememberFace(shelf: Shelf, product: FaceInfo & ProductImageSource) {
  const { appId, name, names } = product
  if (!appId || !name) return
  const rest = library[shelf].value.filter(face => face.appId !== appId)
  const face = { appId, name, names, appLanguage: product.appLanguage, imageUrl: getProductImageUrl(product) }
  write(shelf, [face, ...(shelf === 'recent' ? rest.slice(0, 23) : rest)])
}
