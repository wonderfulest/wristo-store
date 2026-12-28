import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'node:path'
import { browsePages, browseSearch } from './browse.mjs'

const escape = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

// Render exactly the same Vue article, with no browser or API request per page.
export async function writeCollections(shell, origin, write, catalog, reviewed) {
  const vite = await createServer({
    configFile: false, appType: 'custom', logLevel: 'error', plugins: [vue()],
    server: { middlewareMode: true, hmr: false, watch: null, ws: false },
    optimizeDeps: { noDiscovery: true },
    resolve: { alias: { '@': path.resolve('src') } },
  })
  try {
    const { default: Content } = await vite.ssrLoadModule('/src/views/collections/CollectionReading.vue')
    const { default: Browse } = await vite.ssrLoadModule('/src/views/collections/BrowseFaces.vue')
    const { collectionSearch } = await vite.ssrLoadModule('/src/utils/collectionSearch.ts')
    const { default: collections } = await vite.ssrLoadModule('/src/content/collections.json')
    const byId = new Map(catalog.map(card => [card.appId, card]))
    const pages = browsePages(reviewed)
    // The paginated index is static. Keep the store stylesheet and analytics,
    // without starting the SPA router over a completed document.
    const staticShell = shell.replace(/<script [^>]*type="module"[^>]*>[\s\S]*?<\/script>|<link [^>]*rel="modulepreload"[^>]*>/g, '')
    for (const page of [undefined, ...collections, ...pages]) {
      for (const pick of page?.products || []) {
        const current = byId.get(pick.appId)
        if (!current || current.name.trim() !== pick.name || current.garminImageUrl !== pick.image ||
            current.garminStoreUrl !== pick.garminStoreUrl) {
          throw Error('Review collection pick ' + pick.appId + ' in ' + page.slug)
        }
      }
      const directory = !!page?.items
      const seo = directory ? browseSearch(origin, page) : collectionSearch(origin, page)
      const url = origin + seo.path
      const body = await renderToString(createSSRApp(directory ? Browse : Content, { page }))
      const scripts = seo.jsonLd.map(obj => '<script type="application/ld+json" data-seo-jsonld="true">' +
        JSON.stringify(obj).replaceAll('<', '\\u003c') + '</script>').join('\n')
      const html = (directory ? staticShell : shell)
        .replace(/<title>.*?<\/title>/, () => '<title>' + escape(seo.title) + '</title>')
        .replace(/<link rel="canonical"[^>]*>|<meta property="og:url"[^>]*>/g, '')
        .replace(/(<meta (?:name|property)="(?:og:|twitter:)?(title|description|image)" content=")[^"]*/g,
          (_,prefix,key) => prefix + escape(seo[key]))
        .replace('</head>', () => '<link rel="canonical" href="' + escape(url) + '"><meta property="og:url" content="' + escape(url) + '">' + scripts + '</head>')
        .replace('<div id="app"></div>', () => '<div id="app">' + body + '</div>')
      if (!html.includes('<h1>') || !html.includes('CollectionPage')) throw Error('Missing collection HTML for ' + url)
      await write(seo.path, html)
    }
    return pages.map(page => page.route)
  } finally {
    await vite.close()
  }
}
