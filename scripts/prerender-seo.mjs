import { writeCollections } from './collections.mjs'
import { heldProducts, writeEditorial } from './editorial.mjs'
import { writeSitemaps } from './product-sitemaps.mjs'
import { publicCatalog } from './public-catalog.mjs'
import { selectPrerenderRoutes, canonicalOrigin, assertRenderedPage, publicCategoryRoutes } from './seo-policy.mjs'
import { chromium } from 'playwright'
import { mapConcurrent, createResponseCache } from './prerender-runtime.mjs'
import { spawn } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { loadEnv } from 'vite'

const rootDir = process.cwd()
const workspaceEnvDir = path.resolve(rootDir, '..')
const envMode = process.env.VITE_WRISTO_MODE || process.env.MODE || (process.env.NODE_ENV === 'development' ? 'development' : 'prod')
const rootEnv = { ...loadEnv(envMode, workspaceEnvDir, ''), ...loadEnv(envMode, rootDir, '') }
for (const [key, value] of Object.entries(rootEnv)) {
  if (process.env[key] === undefined) {
    process.env[key] = value
  }
}
if (process.env.VITE_WRISTO_SITE_URL === undefined && process.env.VITE_WRISTO_STORE_URL) {
  process.env.VITE_WRISTO_SITE_URL = process.env.VITE_WRISTO_STORE_URL
}
const distDir = path.join(rootDir, 'dist')
const siteUrl = canonicalOrigin(process.env.VITE_WRISTO_SITE_URL || 'https://www.wristo.io')
const apiBase = trimTrailingSlash(
  process.env.VITE_WRISTO_PUBLIC_API_BASE_URL ||
    process.env.VITE_WRISTO_API_BASE_URL ||
    'https://api.wristo.io/api',
)
const previewPort = Number(process.env.PRERENDER_PORT || 4177)
const previewUrl = `http://127.0.0.1:${previewPort}`
const maxPrerenderRoutes = Number(process.env.MAX_PRERENDER_ROUTES || 80)
const collections = JSON.parse(await readFile(path.join(rootDir, 'src/content/collections.json'), 'utf8'))
const staticRoutes = [
  '/collections',
  ...collections.map(c => '/collections/' + c.slug),
  '/',
  '/search',
  '/brands',
  '/membership',
  '/purchase-options',
  '/support',
  '/support/checkout',
  '/contact',
  '/terms-and-conditions',
  '/privacy-policy',
  '/top',
  '/creators',
  '/bundle-products',
]
const hiddenFaqGuideRouteSlugs = new Set([
  'garmin-watchface-iq-error-fix-zh',
  'install-error',
  'mina-lcd',
])

import { writeDeviceGuides } from './device-guides.mjs'
const blogPages = JSON.parse(await readFile(path.join(rootDir, 'src/content/blog/pages.json'), 'utf8'))
let guides = []
async function main() {
  const measurement = process.env.VITE_WRISTO_GA_MEASUREMENT_ID || 'G-J92MYN3NVY'
  if (!/^G-[A-Z0-9]+$/i.test(measurement)) throw Error('Invalid GA measurement ID')
  guides = await writeDeviceGuides(distDir, siteUrl, `<script async src="https://www.googletagmanager.com/gtag/js?id=${measurement}"></script>
<script>window.dataLayer=[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${measurement}')</script>`)
  const held = await heldProducts()
  const catalog = (await publicCatalog()).filter(face => !held.has(face.appId))
  const [discoveredRoutes, localizedStaticRoutes] = await Promise.all([
    discoverRoutes(catalog),
    loadLocalizedStaticRoutes(),
  ])
  const blogRoutes = await writeBlogPages()
  // Blog pages have their own canonical. A generic SPA fallback has no fixed URL.
  const fallback = path.join(distDir, 'app.html')
  const shell = await readFile(fallback, 'utf8')
  const reviewed = await writeEditorial(distDir, catalog)
  const browseRoutes = await writeCollections(shell, siteUrl, writeRouteHtml, catalog, reviewed)
  await writeFile(fallback, shell.replace(/<link rel="canonical"[^>]*>|<meta property="og:url"[^>]*>/g, ''))
  const routes = uniqueRoutes([...blogRoutes, ...staticRoutes, ...localizedStaticRoutes, ...discoveredRoutes, ...browseRoutes])
  const prerenderRouteList = selectPrerenderRoutes(uniqueRoutes(staticRoutes), orderedUniqueRoutes(localizedStaticRoutes), orderedUniqueRoutes(discoveredRoutes), maxPrerenderRoutes)

  const robots = await readFile(path.join(rootDir, 'public/robots.txt'), 'utf8')
  await writeFile(path.join(distDir, 'robots.txt'), robots.replace(/^Sitemap:.*$/m, `Sitemap: ${siteUrl}/sitemap.xml`))
  const locales = await loadSupportedLocales()
  const writeSitemap = paths => writeSitemaps(distDir, siteUrl, [...paths, ...guides.map(g => g.route)], reviewed, locales)
  await writeSitemap(routes)
  await writeLlms(routes)

  if (process.env.SKIP_PRERENDER === '1') {
    console.log(`[seo] Generated sitemap and llms.txt for ${routes.length} routes; skipped prerender.`)
    return
  }

  const preview = spawn('npx', ['vite', 'preview', '--strictPort', '--host', '127.0.0.1', '--port', String(previewPort)], {
    cwd: rootDir,
    stdio: ['ignore', 'pipe', 'pipe'],
  })

  preview.stdout.on('data', (chunk) => process.stdout.write(`[vite preview] ${chunk}`))
  preview.stderr.on('data', (chunk) => process.stderr.write(`[vite preview] ${chunk}`))

  try {
    await waitForServer(`${previewUrl}/`)
    const canonicalPaths = await prerenderRoutes(prerenderRouteList)
    const canonicalRoutes = uniqueRoutes(routes.map(route => canonicalPaths.get(route) || route))
    await writeSitemap(canonicalRoutes)
    await writeLlms(canonicalRoutes)
  } finally {
    preview.kill('SIGTERM')
  }

  console.log(
    `[seo] Generated sitemap and llms.txt for ${routes.length} routes; prerendered ${prerenderRouteList.length} routes.`,
  )
}

async function discoverRoutes(searchedProducts) {
  const routes = []
  const [
    categories,
    faqGuideRoutes,
  ] = await Promise.all([
    loadCategories(),
    loadFaqGuideRoutes(),
  ])

  routes.push(...publicCategoryRoutes(asList(categories)))

  for (const product of searchedProducts) {
    const appId = product?.appId
    if (appId !== undefined && appId !== null) {
      const route = `/app/${encodeURIComponent(String(appId))}`
      routes.push(route)
    }
  }

  routes.push(...faqGuideRoutes)

  return routes.filter(Boolean)
}

async function loadCategories() {
  if (process.env.SEO_SNAPSHOT_DIR) {
    try {
      return JSON.parse(await readFile(path.join(process.env.SEO_SNAPSHOT_DIR, 'categories.json'), 'utf8')).data
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
  }
  return safeApiGet('/public/categories/all')
}

async function loadLocalizedStaticRoutes() {
  const locales = await loadSupportedLocales()
  const routes = []
  for (const locale of locales) {
    for (const route of staticRoutes.filter(route => !route.startsWith('/collections'))) {
      routes.push(route === '/' ? `/${locale}` : `/${locale}${route}`)
    }
  }
  return routes
}

async function loadSupportedLocales() {
  try {
    const source = await readFile(path.join(rootDir, 'src/store/locale.ts'), 'utf8')
    const match = source.match(/SUPPORTED_LOCALES\s*=\s*\[([\s\S]*?)\]\s+as const/)
    if (!match) throw new Error('SUPPORTED_LOCALES not found')
    return [...match[1].matchAll(/'([^']+)'/g)].map((item) => item[1]).filter(Boolean)
  } catch (error) {
    console.warn(`[seo] Locale discovery failed: ${error.message}`)
    return ['en']
  }
}

async function loadFaqGuideRoutes() {
  try {
    const source = await readFile(path.join(rootDir, 'src/content/faq-pages.ts'), 'utf8')
    const legacySource = await readFile(path.join(rootDir, 'src/content/faq-pages-legacy.ts'), 'utf8')
    const routes = ['/support']
    for (const match of source.matchAll(/tr\(\s*'([^']+)'\s*,\s*'([^']+)'/g)) {
      if (hiddenFaqGuideRouteSlugs.has(match[2])) continue
      routes.push(`/${encodeURIComponent(match[1])}/support/${encodeURIComponent(match[2])}`)
    }
    for (const post of parseLegacyFaqPosts(legacySource)) {
      if (isHiddenFaqGuideRoutePost(post)) continue
      for (const translation of asList(post?.translations)) {
        if (translation?.lang && translation?.slug && translation?.contentHtml) {
          routes.push(`/${encodeURIComponent(translation.lang)}/support/${encodeURIComponent(translation.slug)}`)
        }
      }
    }
    return uniqueRoutes(routes)
  } catch (error) {
    console.warn(`[seo] Static FAQ guide route discovery failed: ${error.message}`)
    return ['/support']
  }
}

function parseLegacyFaqPosts(source) {
  const match = source.match(/legacyFaqGuidePosts\s*=\s*(\[[\s\S]*?\])\s+as unknown/)
  if (!match) throw new Error('legacyFaqGuidePosts array not found')
  return JSON.parse(match[1])
}

function isHiddenFaqGuideRoutePost(post) {
  return hiddenFaqGuideRouteSlugs.has(post?.slug) ||
    asList(post?.translations).some((translation) => hiddenFaqGuideRouteSlugs.has(translation?.slug))
}

async function prerenderRoutes(routes) {
  // Vercel's build image lacks the shared libraries required by Playwright's downloaded browser.
  const serverlessChromium = process.env.VERCEL && process.platform === 'linux'
    ? (await import('@sparticuz/chromium')).default
    : null
  const browser = await chromium.launch({
    headless: true,
    ...(serverlessChromium
      ? {
          executablePath: await serverlessChromium.executablePath(),
          // Isolated per-route contexts crash Chromium when a single-process context closes.
          args: serverlessChromium.args.filter(arg => arg !== '--single-process'),
        }
      : process.env.PRERENDER_BROWSER_CHANNEL ? { channel: process.env.PRERENDER_BROWSER_CHANNEL } : {}),
  }).catch(error => {
    throw new Error(`SEO build requires a browser. Run npx playwright install chromium, or set PRERENDER_BROWSER_CHANNEL=chrome. ${error.message}`)
  })
  const snapshots = new Map()
  const canonicalPaths = new Map()
  const cachedResponse = createResponseCache()
  const concurrency = Number(process.env.PRERENDER_CONCURRENCY || 3)
  const started = Date.now()

  async function renderRoute(routePath) {
    const pendingApi = new Set()
    const pageErrors = []
    const apiErrors = []
    let lastApiActivity = Date.now()

    const page = await browser.newPage({ viewport: { width: 1366, height: 900 } })
    // Keep the desktop promotion and its scroll lock out of static HTML.
    await page.addInitScript(() => {
      sessionStorage.setItem('wristo:studio-promo:shown', '1')
    })
    page.setDefaultTimeout(25000)
    page.setDefaultNavigationTimeout(12000)
    await page.route('**/*', async (route) => {
      // Fulfill images successfully so gallery error handlers do not remove SEO image URLs.
      if (route.request().resourceType() === 'image') {
        await route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="454" height="454"/>' })
        return
      }
      if (['media', 'font'].includes(route.request().resourceType())) {
        await route.abort()
        return
      }
      const requestUrl = new URL(route.request().url())
      if (requestUrl.hostname === 'www.googletagmanager.com' || requestUrl.hostname === 'www.google-analytics.com') {
        await route.abort()
        return
      }
      if (requestUrl.origin === previewUrl && requestUrl.pathname.startsWith('/api/')) {
        if (!['GET', 'HEAD'].includes(route.request().method()) || requestUrl.pathname.includes('/analytics/')) {
          await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ code: 0, data: null }) })
          return
        }
        pendingApi.add(route)
        lastApiActivity = Date.now()
        try {
          const upstream = `${apiBase}${requestUrl.pathname.replace(/^\/api/, '')}${requestUrl.search}`
          const method = route.request().method()
          const language = route.request().headers()['x-lang'] || 'en'
          const fetchResponse = async () => {
            const response = await fetch(upstream, {
              signal: AbortSignal.timeout(15000),
              method,
              headers: {
                Accept: 'application/json',
                'X-Lang': language,
                'Content-Type': 'application/json',
              },
            })
            return {
              status: response.status,
              contentType: response.headers.get('content-type') || 'application/json',
              body: await response.text(),
            }
          }
          const response = requestUrl.pathname.startsWith('/api/public/')
            ? await cachedResponse(`${method}:${language}:${upstream}`, fetchResponse)
            : await fetchResponse()
          let payload
          try { payload = JSON.parse(response.body) } catch {}
          if (response.status >= 400 || (payload?.code !== undefined && payload.code !== 0)) {
            apiErrors.push(`${requestUrl.pathname}: HTTP ${response.status}, code ${payload?.code}`)
          }
          await route.fulfill(response)
        } catch (error) {
          apiErrors.push(`${requestUrl.pathname}: ${error.message}`)
          await route.fulfill({
            status: 502,
            contentType: 'application/json',
            body: JSON.stringify({ code: 500, msg: error.message, data: null }),
          })
        } finally {
          pendingApi.delete(route)
          lastApiActivity = Date.now()
        }
        return
      }
      await route.continue()
    })
    page.on('pageerror', (error) => {
      pageErrors.push(error.message)
    })

    try {
      // A new browser context starts with empty storage/cookies; no extra app navigation.
      await page.goto(`${previewUrl}${routePath}`, { waitUntil: 'domcontentloaded', timeout: 20000 })
      await page.waitForFunction(() => Array.from(document.querySelectorAll('main h1, main h2')).some(heading => !!heading.textContent?.trim()))
      const deadline = Date.now() + 20000
      while (pendingApi.size || Date.now() - lastApiActivity < 400) {
        if (Date.now() > deadline) throw new Error('API did not settle')
        await new Promise(resolve => setTimeout(resolve, 100))
      }
      if (routePath.startsWith('/app/')) {
        await page.waitForFunction(() => !!document.querySelector('h1.product-title')?.textContent?.trim())
      }
      if (pageErrors.length || apiErrors.length) throw new Error('Page or API errors')
      const html = ensureDoctype((await page.content()).replaceAll(previewUrl, siteUrl))
      assertRenderedPage(routePath, html, siteUrl)
      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href')
      canonicalPaths.set(routePath, new URL(canonical).pathname)
      snapshots.set(routePath, html)
    } catch (error) {
      throw new Error(`${routePath}: ${error.message}; ${[...pageErrors, ...apiErrors].join('; ')}`)
    } finally {
      await page.close()
    }
  }

  try {
    console.log(`[seo] Rendering ${routes.length} routes with ${concurrency} workers`)
    await mapConcurrent(routes, concurrency, async (route, index) => {
      const routeStarted = Date.now()
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          await renderRoute(route)
          console.log(`[seo] Prerender ${index + 1}/${routes.length}: ${route} (${((Date.now() - routeStarted) / 1000).toFixed(1)}s)`)
          return
        } catch (error) {
          if (attempt === 2) throw error
          console.warn(`[seo] Retrying ${route} in a fresh context: ${error.message}`)
        }
      }
    })
  } finally {
    await browser.close()
  }
  console.log(`[seo] Prerender completed in ${((Date.now() - started) / 1000).toFixed(1)}s`)
  // Write only after rendering finishes: the preview server must keep serving the original shell.
  for (const [route, html] of snapshots) await writeRouteHtml(route, html)
  return canonicalPaths
}

async function writeLlms(routes) {
  const lines = [
    '# Wristo',
    '',
    'Wristo is a storefront for Garmin Connect IQ watch faces, bundles, creator collections, and setup guides.',
    '',
    '## Core pages',
    `- Home: ${siteUrl}/`,
    `- Top watch faces: ${siteUrl}/top`,
    `- Bundles: ${siteUrl}/bundle-products`,
    `- FAQ: ${siteUrl}/support`,
    '## Watch face collections',
    '- [Browse by design](' + siteUrl + '/collections#all-designs)',
    ...collections.map(c => '- [' + c.title + '](' + siteUrl + '/collections/' + c.slug + ')'),
    '',
    '## Watch face guides',
    ...blogPages.filter(page => page.path !== '/blog').map(page => `- [${page.title.split(' |')[0]}](${siteUrl}${page.path})`),
    '',
    '## Device guides',
    ...guides.map(g => `- [${g.title}](${siteUrl}${g.route})`),
    '',
    '## Indexed routes',
    ...routes.slice(0, 200).map((route) => `- ${siteUrl}${route}`),
    '',
  ]
  await writeFile(path.join(distDir, 'llms.txt'), lines.join('\n'))
}

async function writeRouteHtml(route, html) {
  if (/^\/browse\/[a-z0-9-]+\.html$/.test(route)) {
    await mkdir(path.join(distDir, 'browse'), { recursive: true })
    return writeFile(path.join(distDir, route), html)
  }
  const outputPath =
    route === '/'
      ? path.join(distDir, 'index.html')
      : path.join(distDir, route.replace(/^\/+/, ''), 'index.html')
  await mkdir(path.dirname(outputPath), { recursive: true })
  await writeFile(outputPath, html)
}

async function safeApiGet(endpoint) {
  try {
    const response = await fetch(`${apiBase}${endpoint}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(15000),
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const payload = await response.json()
    return unwrapApiResponse(payload)
  } catch (error) {
    console.warn(`[seo] API route discovery failed for ${endpoint}: ${error.message}`)
    return []
  }
}

function unwrapApiResponse(payload) {
  if (payload && typeof payload === 'object' && 'data' in payload) return payload.data
  return payload
}

function asList(value) {
  if (Array.isArray(value)) return value
  if (Array.isArray(value?.list)) return value.list
  if (Array.isArray(value?.items)) return value.items
  return []
}

async function waitForServer(url) {
  const deadline = Date.now() + 30000
  let lastError
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url)
      if (response.ok) return
    } catch (error) {
      lastError = error
    }
    await new Promise((resolve) => setTimeout(resolve, 500))
  }
  throw lastError || new Error(`Timed out waiting for ${url}`)
}

function uniqueRoutes(routes) {
  return orderedUniqueRoutes(routes)
    .filter((route) => route.startsWith('/'))
    .filter((route) => !isNoindexRoute(route))
    .sort((a, b) => (a === '/' ? -1 : b === '/' ? 1 : a.localeCompare(b)))
}

function orderedUniqueRoutes(routes) {
  return [...new Set(routes.map(normalizeRoutePath))]
    .filter((route) => route.startsWith('/'))
    .filter((route) => !isNoindexRoute(route))
}

function normalizeRoutePath(value) {
  if (!value) return '/'
  try {
    if (/^https?:\/\//i.test(value)) return new URL(value).pathname || '/'
  } catch {}
  const route = value.startsWith('/') ? value : `/${value}`
  return route.replace(/\/+$/, '') || '/'
}

function isNoindexRoute(route) {
  return [
    '/auth',
    '/checkout',
    '/checkout-subscription',
    '/payment',
    '/auto-unlock',
    '/subscription-management',
    '/subscription-cancel',
    '/activate',
    '/purchases-history',
    '/user',
    '/email',
    '/preferences',
    '/unsubscribe',
    '/code',
    '/unlock',
  ].some((prefix) => route === prefix || route.startsWith(`${prefix}/`))
}

function trimTrailingSlash(value) {
  return value.replace(/\/+$/, '')
}

function escapeXml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function ensureDoctype(html) {
  return html.toLowerCase().startsWith('<!doctype') ? html : `<!doctype html>\n${html}`
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})


// Keep the editorial content readable before the shared Vue layout mounts.
async function writeBlogPages() {
  const source = path.join(rootDir, 'src/content/blog')
  const shell = await readFile(path.join(distDir, 'index.html'), 'utf8')
  const pages = blogPages
  await mkdir(path.join(distDir, 'blog'), { recursive: true })
  await Promise.all(pages.map(async page => {
    const content = await readFile(path.join(source, page.file), 'utf8')
    const url = escapeXml(siteUrl + page.path)
    const schema = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': page.path === '/blog' ? 'Blog' : 'BlogPosting',
      headline: page.title.split(' |')[0],
      description: page.description,
      image: page.image,
      url: siteUrl + page.path,
      publisher: { '@type': 'Organization', name: 'Wristo' },
    }).replaceAll('<', '\\u003c')
    const html = shell
      .replace('</head>', () => `<script type="application/ld+json">${schema}</script></head>`)
      .replace(/<title>.*?<\/title>/, () => `<title>${escapeXml(page.title)}</title>`)
      .replace(/(<link rel="canonical" href=")[^"]*/, (_, prefix) => prefix + url)
      .replace(/(<meta (?:property|name)="(?:og:|twitter:)?(title|description|image|url|type)" content=")[^"]*/g,
        (_, prefix, key) => {
          const values = { ...page, url: siteUrl + page.path, type: page.path === '/blog' ? 'website' : 'article' }
          return prefix + escapeXml(values[key])
        })
      .replace('<div id="app"></div>', () => `<div id="app"><article class="store-blog" lang="en">${content}</article></div>`)
    await writeFile(path.join(distDir, 'blog', page.file), html)
  }))
  return pages.map(page => page.path)
}
