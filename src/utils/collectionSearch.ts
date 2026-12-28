import edits from '../content/collections.json'
export type Collection = typeof edits[number]

export const hub = {
  title: 'Garmin Watch Face Collections',
  description: 'Browse handpicked Garmin watch faces by display, style and everyday use. Compare the layouts, read the selection notes and check your watch model.',
}
export function collectionSearch(origin: string, page?: Collection) {
  const { title, description } = page || hub
  const path = '/collections' + (page ? '/' + page.slug : '')
  const url = origin + path
  const list = page
    ? page.products.map(p => ({ name: p.name, url: origin + '/app/' + p.appId }))
    : edits.map(c => ({ name: c.title, url: origin + '/collections/' + c.slug }))
  const trail = [
    { name: 'Wristo', item: origin + '/' },
    { name: hub.title, item: origin + '/collections' },
    ...(page ? [{ name: page.title, item: url }] : []),
  ]
  const image = (page || edits[0]).products[0].image
  return {
    title: title + ' | Wristo', description, image, path,
    jsonLd: [
      {
        '@context': 'https://schema.org', '@type': 'CollectionPage',
        name: title, description, url, image, inLanguage: 'en',
        mainEntity: {
          '@type': 'ItemList', numberOfItems: list.length,
          itemListElement: list.map((entry,index) => ({ '@type': 'ListItem', position: index + 1, ...entry })),
        },
      },
      {
        '@context': 'https://schema.org', '@type': 'BreadcrumbList',
        itemListElement: trail.map((item,index) => ({ '@type': 'ListItem', position: index + 1, ...item })),
      },
      ...(page ? [{
        '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: 'en',
        mainEntity: [{ '@type': 'Question', name: page.question,
          acceptedAnswer: { '@type': 'Answer', text: page.answer } }],
      }] : []),
    ],
  }
}
