export interface Editorial {
  id: number
  name: string
  title: string
  description: string
  body: string
  image: string
}

export function matchesFace(copy: Editorial | undefined, product: {
  appId?: number | string; name?: string; garminImageUrl?: string | null
}) {
  return copy && copy.id === Number(product.appId) && copy.name === product.name?.trim()
    && copy.image === product.garminImageUrl ? copy : undefined
}

export async function loadEditorial(id: string, origin: string, load = fetch): Promise<Editorial | undefined> {
  if (!/^[1-9]\d{0,17}$/.test(id)) return
  try {
    const result = await load(new URL('/face-copy/' + id.slice(-2) + '.json', origin), {
      signal: AbortSignal.timeout(1800), redirect: 'error',
    })
    if (!result.ok || !result.headers.get('content-type')?.includes('application/json')) return
    return (await result.json())[id]
  } catch {
    return
  }
}
