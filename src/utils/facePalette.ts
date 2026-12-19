// Keep this portable implementation identical in store, cn and miniprogram.
export interface Palette {
  colors: string[]
  regions: { slot: number; x: number; y: number; width: number; height: number; innerRadius: number; outerRadius: number }[]
  fromBuild: boolean
}
export function parseCode(text: string, count: number) {
  return count > 0 && text.length === count * 6 && /^[0-9a-f]+$/i.test(text)
    ? text.toUpperCase().match(/.{6}/g) : null
}
export function randomColors(count: number) {
  return Array.from({ length: count }, () => Array.from({ length: 3 },
    () => (64 + Math.floor(Math.random() * 192)).toString(16)).join('').toUpperCase())
}
function rgb(hex: string) {
  return [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16))
}

// Compile sparse masks once per preview. Do not recolor matching pixels outside bound regions.
export function masks(source: Uint8ClampedArray, size: number, palette: Palette) {
  const owners = new Int16Array(size * size).fill(-1)
  const distances = new Uint16Array(owners.length).fill(65535)
  const defaults = palette.colors.map(rgb)
  const scale = size / 454
  for (const r of palette.regions) {
    const color = defaults[r.slot]
    if (!color) continue
    const endX = Math.min(size, Math.ceil((r.x + r.width) * scale))
    const endY = Math.min(size, Math.ceil((r.y + r.height) * scale))
    for (let y = Math.max(0, Math.floor(r.y * scale)); y < endY; y++) {
      for (let x = Math.max(0, Math.floor(r.x * scale)); x < endX; x++) {
        if (r.outerRadius) {
          const radius2 = ((x + 0.5) / scale - r.x - r.outerRadius) ** 2
            + ((y + 0.5) / scale - r.y - r.outerRadius) ** 2
          if (radius2 < r.innerRadius ** 2 || radius2 > r.outerRadius ** 2) continue
        }
        const pixel = y * size + x
        const k = pixel * 4
        if (source[k + 3] < 32) continue
        const distance = (source[k] - color[0]) ** 2 + (source[k + 1] - color[1]) ** 2 + (source[k + 2] - color[2]) ** 2
        if (distance < 1800 && distance < distances[pixel]) {
          owners[pixel] = r.slot
          distances[pixel] = distance
        }
      }
    }
  }
  const layers = defaults.map(() => [] as number[])
  owners.forEach((slot, i) => { if (slot >= 0) layers[slot].push(i * 4) })
  return {
    matched: layers.filter(layer => layer.length).length,
    paint(target: Uint8ClampedArray, colors: string[]) {
      target.set(source)
      layers.forEach((layer, slot) => {
        if (colors[slot] === palette.colors[slot]) return
        const [red, green, blue] = rgb(colors[slot])
        for (const i of layer) {
          target[i] = red
          target[i + 1] = green
          target[i + 2] = blue
        }
      })
    },
  }
}
