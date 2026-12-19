import type { Palette } from './facePalette'

export type Preview = { pending: true } | { pending: false; base: string; layers: string[] }
export type PaletteResponse = Palette & { schema?: string; preview?: Preview | null }

const size = 454
const count = size * size

export function compilePreview(preview: Preview, slots: number, decode: (text: string) => ArrayBuffer) {
  if (preview.pending || preview.layers.length !== slots || !slots) throw Error('Invalid palette')
  const base = new Uint8Array(decode(preview.base))
  if (base.length !== count * 3) throw Error('Invalid base')
  const rgba = new Uint8ClampedArray(count * 4)
  for (let p = 0; p < count; p++) {
    const i = p * 4
    rgba[i] = base[p*3]
    rgba[i+1] = base[p*3+1]
    rgba[i+2] = base[p*3+2]
    const distance = Math.hypot(p % size + .5 - 227, Math.floor(p / size) + .5 - 227)
    rgba[i+3] = (227.5 - distance) * 255
  }
  const layers = preview.layers.map(text => {
    const bytes = text ? new Uint8Array(decode(text)) : new Uint8Array()
    const view = new DataView(bytes.buffer)
    let end = 0
    for (let i = 0; i < bytes.length;) {
      const start = view.getUint32(i,true)
      const length = view.getUint16(i+4,true)
      if (!length || start < end || start + length > base.length || i + 6 + length > bytes.length) throw Error('Invalid mask')
      end = start + length
      i += 6 + length
    }
    return view
  })
  return {
    matched: layers.filter(layer => layer.byteLength).length,
    paint(target: Uint8ClampedArray, colors: string[]) {
      target.set(rgba)
      layers.forEach((layer, slot) => {
        const rgb = parseInt(colors[slot],16)
        const components = [rgb >> 16, rgb >> 8 & 255, rgb & 255]
        for (let i = 0; i < layer.byteLength;) {
          let channel = layer.getUint32(i,true)
          const end = i + 6 + layer.getUint16(i+4,true)
          i += 6
          while (i < end) {
            const coverage = layer.getUint8(i++) / 255
            target[channel + Math.floor(channel / 3)] += coverage * components[channel % 3]
            channel++
          }
        }
      })
    },
  }
}
