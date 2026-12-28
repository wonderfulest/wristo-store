import topics from '../src/content/watch-faces/browse.json' with { type: 'json' }
import { translator } from '../src/content/watch-faces/words.ts'

const topicByMotif = new Map()
const slugs = new Set()
const t = translator('en')
for (const topic of topics) {
  if (slugs.has(topic.slug) || !/^[a-z]+(?:-[a-z]+)*$/.test(topic.slug)) throw Error('Invalid topic ' + topic.slug)
  slugs.add(topic.slug)
  for (const key of topic.motifs) {
    t('art.' + key)
    if (topicByMotif.has(key)) throw Error('Ambiguous topic for ' + key)
    topicByMotif.set(key, topic)
  }
}

export function topicFor(face) {
  const topic = topicByMotif.get(face.motif)
  if (!topic) throw Error('Missing design topic for ' + face.motif)
  return { href: browsePath(topic.slug), text: topic.title }
}
export function sharesTopic(a,b) {
  return topicByMotif.has(a.motif) && topicByMotif.get(a.motif) === topicByMotif.get(b.motif)
}
const browsePath = (slug, i = 0) => '/browse/' + slug + (i ? '-' + (i + 1) : '') + '.html'
const byName = new Intl.Collator('en', { numeric: true, sensitivity: 'base' })
const sortName = face => face.name.replace(/^Free\s*·\s*/i, '')

// Split evenly so adding a design never creates a final page with a single card.
// Each page links to every sibling. No infinite scroll or filter URLs to crawl.
export function browsePages(reviewed) {
  const grouped = Map.groupBy(reviewed, face => topicFor(face).href)
  const pages = []
  for (const topic of topics) {
    const rows = grouped.get(browsePath(topic.slug))
    if (!rows?.length) continue
    rows.sort((a,b) => byName.compare(sortName(a), sortName(b)) || a.id - b.id)
    const count = Math.ceil(rows.length / 48)
    const siblings = Array.from({length: count}, (_,i) => browsePath(topic.slug,i))
    for (const [i, route] of siblings.entries()) {
      const start = Math.floor(i * rows.length / count)
      const items = rows.slice(start, Math.floor((i+1) * rows.length / count))
      const title = topic.title + (i ? ' · Page ' + (i+1) : '')
      const description = 'Compare ' + items.length + ' designs in ' + title +
        ', including ' + items.slice(0,2).map(x=>x.name).join(' and ') + '. View each dial and check your model.'
      pages.push({ route, title, description, topic, items, siblings, total: rows.length, start, index:i })
    }
  }
  return pages
}

export function browseSearch(origin, page) {
  const url = origin + page.route
  const { title, description, items, topic } = page
  const image = items[0].image
  const trail = [
    {name:'Wristo', item:origin+'/'},
    {name:'Collections', item:origin+'/collections'},
    {name:topic.label, item:origin+page.siblings[0]},
    ...(page.index ? [{name:'Page ' + (page.index+1), item:url}] : []),
  ]
  return {
    path: page.route, title:title+' | Wristo', description, image,
    jsonLd: [{
      '@context':'https://schema.org', '@type':'CollectionPage', name:title,
      url, description, inLanguage:'en', image,
      mainEntity: { '@type':'ItemList', numberOfItems:items.length,
        itemListElement: items.map((f,i)=>({
          '@type':'ListItem', position:i+1, name:f.name, url:origin+'/app/'+f.id, image:f.image,
        })),
      },
    },{
      '@context':'https://schema.org', '@type':'BreadcrumbList',
      itemListElement:trail.map((entry,i)=>({'@type':'ListItem', position:i+1, ...entry})),
    }],
  }
}
