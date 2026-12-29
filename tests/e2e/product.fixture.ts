import { test as base, expect, type Request } from 'playwright/test'
import { fileURLToPath } from 'node:url'
import { createServer, type ViteDevServer } from 'vite'

type App = 'store' | 'sso' | 'sso-cn' | 'dashboard' | 'merchant' | 'studio' | 'cn'
type Site = (app: App) => Promise<string>
type Reply = (req: Request) => unknown
export function apiPath(req: Request): string {
  return new URL(req.url()).pathname.replace(/^\/wristo-api\//, '/api/')
}
export class BusinessError {
  constructor(readonly code: number | string, readonly msg: string) {}
}
type QA = {
  site: Site
  api: (methodAndPath: string, reply: Reply) => void
  signedIn: (app: App, role: string, profile?: Record<string, unknown>) => Promise<string>
  calls: Request[]
  capture: (name: string) => Promise<void>
}

export const test = base.extend<{ qa: QA }, { site: Site }>({
  site: [async ({}, use) => {
    const servers = new Map<App, ViteDevServer>()
    const site: Site = async app => {
      if (!servers.has(app)) {
        const module = app === 'sso-cn' ? 'sso' : app
        const root = fileURLToPath(new URL(`../../../wristo-${module}/`, import.meta.url))
        const define: Record<string, string> = {}
        if (module === 'sso') {
          define['import.meta.env.VITE_WRISTO_REGION'] = JSON.stringify(app === 'sso-cn' ? 'cn' : 'global')
        }
        if (app === 'cn') {
          define['import.meta.env.VITE_API_BASE_URL'] = '"/api"'
          define['import.meta.env.VITE_CN_API_BASE_URL'] = '"/api-cn"'
        }
        if (app === 'store') {
          const sso = await site('sso')
          define['import.meta.env.VITE_WRISTO_SSO_LOGIN_URL'] = JSON.stringify(sso + '/login')
          define['import.meta.env.VITE_WRISTO_SSO_SIGNUP_URL'] = JSON.stringify(sso + '/register')
          define['import.meta.env.VITE_WRISTO_SSO_REDIRECT_URI'] = '""'
        }
        const server = await createServer({
          root, define, mode: 'test', logLevel: 'error', clearScreen: false,
          cacheDir: app === 'sso-cn' ? 'node_modules/.vite-product-qa-cn' : 'node_modules/.vite-product-qa',
          optimizeDeps: {
            entries: ['index.html'],
            // Auto-imported components are invisible to Vite's initial scan. Discover their
            // entry points up front so a lazy route cannot reload Vue midway through a test.
            ...(module === 'studio' && {
              include: ['element-plus/es', 'element-plus/es/components/*/style/css'],
            }),
          },
          server: { host: '127.0.0.1', port: 0, strictPort: false, watch: null, hmr: false, open: false },
          plugins: [{
            name: 'no-api-proxy-in-product-tests',
            configResolved(config) { config.server.proxy = undefined },
          }],
        })
        servers.set(app, server)
        await server.listen()
      }
      return new URL(servers.get(app)!.resolvedUrls!.local[0]).origin
    }
    try { await use(site) }
    finally { for (const server of servers.values()) await server.close() }
  }, { scope: 'worker' }],

  qa: async ({ page, context, site, browserName }, use, info) => {
    const origins = new Set<string>()
    const calls: Request[] = []
    const errors: string[] = []
    const warnings = new Set<string>()
    const offlineFrames = new Set<string>()
    const routes = new Map<string, Reply>([
      ['POST /api/user-activity', () => true],
      ['POST /api/public/analytics/studio-conversion', () => true],
      ['GET /api/public/products/garmin-devices/list', () => []],
      ['GET /api/public/categories/all', () => []],
      ['GET /api/public/config', () => ({})],
      ['GET /api/public/v2/home/recommendations', () => ({ enabled: false, sections: [] })],
      ['GET /api/public/products/hot', () => []],
    ])
    page.on('pageerror', error => errors.push(error.message))
    page.on('response', response => {
      if (response.status() >= 400) errors.push(`${response.status()} ${new URL(response.url()).pathname}`)
    })
    page.on('console', msg => {
      // These permissions belong to the offline home video frame. Keep unsupported
      // browser capabilities in the report, and fail on every other warning.
      const unsupported = browserName === 'firefox' && msg.text().match(
        /Feature Policy: Skipping unsupported feature name “(accelerometer|autoplay|clipboard-write|encrypted-media|gyroscope|picture-in-picture|web-share)”\./,
      )
      if (msg.type() === 'warning' && (unsupported || msg.text() === "Unrecognized feature: 'web-share'.")) {
        warnings.add(unsupported ? unsupported[0] : msg.text())
        return
      }
      if (browserName === 'firefox' && msg.type() === 'warning' &&
          msg.text().includes('Layout was forced before the page was fully loaded.') &&
          [...offlineFrames].some(url => msg.text().includes(`{file: "${url}" line: 0}`))) {
        warnings.add('Firefox requested layout while loading the offline video frame.')
        return
      }
      if (msg.type() === 'error' || msg.type() === 'warning') errors.push(msg.text().slice(0, 300))
    })
    // Only Vite's own loopback websocket is allowed.
    await context.routeWebSocket(url => !origins.has(url.origin.replace(/^ws:/, 'http:')), ws => ws.close())
    await context.route('**/*', async route => {
      const req = route.request()
      const url = new URL(req.url())
      const path = apiPath(req)
      const key = `${req.method()} ${path}`
      if (origins.has(url.origin)) {
        if (key === 'GET /_wristo/visitor-region') return route.fulfill({ json: { countryCode: null, mainlandChina: false } })
        if (path.startsWith('/api/') || path.startsWith('/api-cn/')) {
          calls.push(req)
          const reply = routes.get(key)
          if (reply) {
            const value = await reply(req)
            return route.fulfill({ json: value instanceof BusinessError ? value : { code: 0, data: value } })
          }
        } else if (req.method() === 'GET') {
          return route.continue()
        }
      } else if (req.method() === 'GET') {
        // Keep third-party widgets, fonts and CDN assets offline.
        if (url.hostname === 'www.youtube.com' && url.pathname.startsWith('/embed/')) {
          offlineFrames.add(url.href)
          return route.fulfill({
            contentType: 'text/html',
            body: '<!doctype html><html><head><title>Offline video fixture</title></head><body></body></html>',
          })
        }
        if (url.hostname === 'cdn.wristo.io' && url.pathname.endsWith('/wristo-logo-horizontal.svg')) {
          return route.fulfill({ path: fileURLToPath(new URL('../../../wristo-sso/public/brand/wristo-logo-horizontal.svg', import.meta.url)) })
        }
        if (/^api\.iconify\.design$|^api\.simplesvg\.com$|^api\.unisvg\.com$/.test(url.hostname)) {
          return route.fulfill({ json: { prefix: url.pathname.slice(1, -5), icons: {}, not_found: url.searchParams.get('icons')?.split(',') } })
        }
        if (req.resourceType() === 'script') return route.fulfill({ contentType: 'text/javascript', body: '' })
        if (req.resourceType() === 'stylesheet') return route.fulfill({ contentType: 'text/css', body: '' })
        if (req.resourceType() === 'image') return route.fulfill({
          contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"/>',
        })
      }
      errors.push(`Unhandled ${key}`)
      return route.fulfill({ status: 404, json: { code: 404, msg: 'Missing test fixture' } })
    })
    let captures = 0
    const capture = async (name: string) => {
      const path = info.outputPath(name + '.png')
      await page.screenshot({ path, animations: 'disabled' })
      info.attachments.push({ name, path, contentType: 'image/png' })
      captures++
      expect(origins.has(new URL(page.url()).origin)).toBeTruthy()
      await expect(page).toHaveTitle(/\S/)
      await expect(page.locator('#app')).toHaveText(/\S/)
      await expect(page.locator('vite-error-overlay')).toHaveCount(0)
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'horizontal overflow').toBeLessThanOrEqual(1)
    }
    await use({
      site: async app => {
        const origin = await site(app)
        origins.add(origin)
        return origin
      },
      api: (key, reply) => { routes.set(key, reply) },
      signedIn: async (app, role, profile = {}) => {
        const origin = await site(app)
        origins.add(origin)
        const userInfo = { id: 805, username: 'alex', nickname: 'Alex', email: 'alex@example.test',
          roles: [{ roleCode: role }], ...profile }
        routes.set('GET /api/users/info', () => userInfo)
        await page.addInitScript(({ origin, userInfo }) => {
          if (location.origin === origin && !sessionStorage.getItem('qa-seeded')) {
            sessionStorage.setItem('qa-seeded', 'true')
            localStorage.setItem('wristo-user', JSON.stringify({ token: 'fixture-user', userInfo }))
          }
        }, { origin, userInfo })
        return origin
      },
      calls,
      capture,
    })
    if (captures === 0 && info.status === 'passed') await capture('final-state')
    await info.attach('requests', {
      body: JSON.stringify({ requests: calls.map(req => req.method() + ' ' + new URL(req.url()).pathname), warnings: [...warnings], errors }, null, 2),
      contentType: 'application/json',
    })
    expect([...new Set(errors)], 'browser console and network').toEqual([])
  },
})

export { expect }
