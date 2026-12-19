import { readFile, mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

export async function writeEditorial(dist, routes) {
  const file = process.env.WRISTO_SEO_COPY || '../generated/seo-dual/wristo.json'
  const raw = await readFile(file, 'utf8').catch(error => {
    if (error.code !== 'ENOENT' || process.env.WRISTO_SEO_COPY) throw error
    console.warn('[seo] No local editorial snapshot, retaining live product summaries')
  })
  if (!raw) return
  const entries = JSON.parse(raw)
  const shards = new Map()
  const allowed = new Set(routes)
  for (const [key, row] of Object.entries(entries)) {
    if (!allowed.has('/app/' + key)) continue
    if (String(row.id) !== key || !/^\d+$/.test(key) || !row.title || !row.description || !row.body) throw Error('Invalid copy ' + key)
    const suffix = key.slice(-2)
    if (!shards.has(suffix)) shards.set(suffix, {})
    shards.get(suffix)[key] = row
  }
  const dir = path.join(dist, 'face-copy')
  await mkdir(dir, {recursive:true})
  for (const [key, shard] of shards) await writeFile(path.join(dir, key+'.json'), JSON.stringify(shard))
  console.log('[seo] Product summaries:', [...shards.values()].reduce((sum,x)=>sum+Object.keys(x).length,0))
}
