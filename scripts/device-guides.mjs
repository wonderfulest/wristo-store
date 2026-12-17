import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const guides = [
  ['fenix-8', 'Fenix 8', 'Check the case size and Solar designation on your watch before choosing a face. The three picks below list the 43 mm, 47/51 mm and Solar 47 and 51 mm variants. For a trail day, compare the contrast of the hands against the dial first. For daily use, check whether the smaller fields remain readable at a glance.'],
  ['forerunner-970', 'Forerunner 970', 'For a quick time check between intervals, start with large, distinct digits. For recovery days, compare how much space each layout gives secondary information. These picks list the Forerunner 970. A watch face changes the clock screen and leaves your activity data screens separate.'],
]
export async function writeDeviceGuides(dir, origin, analytics) {
  const collections = JSON.parse(await readFile('src/content/collections.json', 'utf8'))
  // Verified against the public product device lists. Do not substitute new picks automatically.
  const picks = [178844, 177460, 161195].map(id =>
    collections.flatMap(c => c.products).find(p => p.appId === id))
  return Promise.all(guides.map(async ([slug, model, intro]) => {
    const route = '/garmin-' + slug + '-watch-faces.html'
    const title = 'Garmin ' + model + ' watch faces'
    const description = 'Compare Titan Grid, Ember Gauge and Mountain Tactical for Garmin ' + model + '. Check device support and install through Connect IQ.'
    const schema = {'@context':'https://schema.org','@type':'ItemList',name:title,
      itemListElement:picks.map((p,i)=>({'@type':'ListItem',position:i+1,name:p.name,url:origin+'/app/'+p.appId}))}
    await writeFile(path.join(dir,route), `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | Wristo</title><link rel="canonical" href="${origin}${route}">
<meta name="description" content="${description}"><meta property="og:image" content="${picks[0].image}">
<script type="application/ld+json">${JSON.stringify(schema)}</script>
${analytics}
<style>body{margin:auto;padding:4vw;max-width:1060px;background:#101519;color:#eff4f5;font:17px/1.6 system-ui}a{color:#94e8cc}h1{font-size:clamp(34px,5vw,64px);line-height:1.1}p{max-width:75ch;color:#cad3da}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:18px}article{padding:22px;background:#1d252b;border-radius:18px}img{display:block;margin:auto;width:80%;height:auto}</style></head>
<body><a href="/">Wristo</a><main><h1>${title}</h1><p>${intro}</p><section>
${picks.map(p=>`<article><a href="/app/${p.appId}"><img width="280" height="280" alt="${p.name} preview" src="${p.image}"><h2>${p.name}</h2></a><p>${p.reason}</p><a href="${p.garminStoreUrl}">View on Connect IQ ↗</a></article>`).join('')}
</section><h2>How do I install a face on my ${model}?</h2>
<p>Open the face above and check your exact model under supported devices. Review pricing on Wristo, then select your paired watch in Connect IQ, install and sync. If the watch displays an activation code, <a href="/code">enter the code on Wristo</a>.</p>
<a href="/support">Installation help</a></main></body></html>`)
    return {route,title}
  }))
}
