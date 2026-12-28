import { readFile } from 'node:fs/promises'
import { promisify } from 'node:util'
import { execFile } from 'node:child_process'

async function loadPage(page) {
  if (process.env.SEO_SNAPSHOT_DIR) {
    return JSON.parse(await readFile(process.env.SEO_SNAPSHOT_DIR + '/' + page + '.json', 'utf8'))
  }
  const base = (process.env.VITE_WRISTO_PUBLIC_API_BASE_URL || process.env.VITE_WRISTO_API_BASE_URL || 'https://api.wristo.io/api').replace(/\/$/, '')
  const path = typeof page === 'number' ? 'search/v2?keyword=&pageNum=' + page + '&pageSize=100' : page + '?limit=60'
  const url = base + '/public/products/' + path
  const { stdout } = await promisify(execFile)('curl', ['-fsS', '--retry', '2', '--max-time', '40', url], { maxBuffer: 8e6 })
  return JSON.parse(stdout)
}

export async function publicCatalog(load = loadPage) {
  const rows = new Map()
  let pages = 1, total
  async function read(page) {
    const { code, data } = await load(page)
    if (code !== 0 || data?.pageNum !== page || !Array.isArray(data.list) ||
        !Number.isSafeInteger(data.total) || data.total < 1 || !Number.isSafeInteger(data.pages) ||
        data.pages < 1 || data.pages > data.total || !data.list.length) throw Error('Invalid catalog page ' + page)
    if (page === 1) {
      pages = data.pages
      total = data.total
    }
    if (data.total !== total || data.pages !== pages) throw Error('Catalog changed during build')
    for (const row of data.list) {
      if (!Number.isSafeInteger(row.appId) || row.appId < 1 || rows.has(row.appId)) throw Error('Invalid or duplicate appId on page ' + page)
      rows.set(row.appId, row)
    }
  }
  await read(1)
  let next = 2
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (next <= pages) await read(next++)
  }))
  if (rows.size !== total) throw Error('Incomplete public catalog')
  const combined = new Map()
  for (const source of ['hot', 'new']) {
    const { code, data } = await load(source)
    const list = data?.list ?? data
    if (code !== 0 || !Array.isArray(list)) throw Error('Invalid feed ' + source)
    for (const row of list) {
      if (Number.isSafeInteger(row.appId) && row.appId > 0) combined.set(row.appId, row)
    }
  }
  for (const [id, row] of [...rows].sort(([a], [b]) => a-b)) combined.set(id, row)
  return [...combined.values()].filter(x => Number(x.publiclyVisible ?? 1) === 1 && Number(x.isActive ?? 1) === 1 &&
    !x.isDeleted && !x.gameKey && x.storeVisibility !== 'HIDDEN' && x.name?.trim())
}
