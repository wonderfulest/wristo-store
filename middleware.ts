import { productPreview } from './scripts/product-preview.ts'
import { geolocation, next } from '@vercel/functions'

export default async function middleware(request: Request) {
  if (new URL(request.url).pathname !== '/_wristo/visitor-region') {
    return await productPreview(request) ?? next()
  }
  const detectedCountry = geolocation(request).country
  const countryCode = detectedCountry?.toUpperCase() || null

  return Response.json(
    {
      countryCode,
      mainlandChina: countryCode === 'CN',
    },
    {
      headers: {
        'Cache-Control': 'private, no-store',
      },
    },
  )
}

export const config = {
  matcher: ['/_wristo/visitor-region', '/app/:id', '/:lang/app/:id'],
}
