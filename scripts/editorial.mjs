import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { sharesTopic, topicFor } from './browse.mjs'
import { translator } from '../src/content/watch-faces/words.ts'

const library = new URL('../src/content/watch-faces/', import.meta.url)
const imageFor = row => row.garminImageUrl || row.rawImageUrl || row.fallbackImageUrl
const compareId = (a, b) => a.id - b.id

export function identity(row) {
  const fields = [row.appId, row.name.trim(), row.designId, imageFor(row)]
  return createHash('sha256').update(JSON.stringify(fields)).digest('hex').slice(0, 20)
}

export async function readNotes() {
  const files = (await readdir(library)).filter(name => name.endsWith('.psv')).sort()
  const sources = await Promise.all(files.map(file => readFile(new URL(file, library), 'utf8')))
  return sources.flatMap(source => source.trim().split(/\r?\n/)).filter(Boolean)
}

// A list card can outlive an author's change to publication settings.
export async function heldProducts() {
  const data = await readFile(new URL('held.txt', library), 'utf8')
  return new Set(data.split(/\s+/).filter(Boolean).map(id => {
    if (!/^[1-9]\d*$/.test(id)) throw Error('Invalid held product ID')
    return Number(id)
  }))
}

// Only literal subjects in the editor's observation can become a second motif.
// No interpretation of product names, sales categories or configurable fields.
const details = [
  ['peony', /peon(?:y|ies)/], ['lily', /lily|lilies/], ['daisy', /dais(?:y|ies)/],
  ['dahlia', /dahlias?/], ['tulip', /tulips?/], ['sunflower', /sunflowers?/], ['orchid', /orchids?/],
  ['butterfly', /butterfl(?:y|ies)/], ['pumpkin', /pumpkins?/], ['skull', /skulls?/],
  ['astronaut', /astronauts?/], ['ghost', /ghosts?/], ['bee', /bees?/],
  ['cat', /cats?|kittens?|tabby/], ['dog', /dogs?|pupp(?:y|ies)/], ['rabbit', /rabbits?/],
  ['bear', /bears?/], ['deer', /deer|stag|reindeer/], ['wolf', /wolf|wolves/],
  ['dragon', /dragons?/], ['boat', /sailboats?|boats?|ships?|yachts?/],
  ['bird', /birds?|hummingbirds?|eagles?/], ['bamboo', /bamboo/], ['cactus', /cactus|cacti/],
  ['panda', /(?<!red )pandas?/], ['fox', /fox(?:es)?/], ['owl', /owls?/], ['squirrel', /squirrels?/],
  ['whale', /whales?/], ['crab', /crabs?/], ['shark', /sharks?/], ['penguin', /penguins?/],
  ['flamingo', /flamingos?/], ['swan', /swans?/], ['turtle', /turtles?/], ['dolphin', /dolphins?/],
  ['paw', /paw prints?/], ['fish', /fish|goldfish|koi/], ['mushroom', /mushrooms?/],
  ['santa', /santa/], ['snowman', /snowm[ae]n/], ['snowflake', /snowflakes?/],
  ['gifts', /gifts?|presents/], ['gnome', /gnomes?/], ['aurora', /auroras?/],
  ['scarf', /scarf|scarves/], ['cup', /cups?|mugs?/], ['hat', /hats?/], ['book', /books?/],
  ['tent', /tents?/], ['house', /houses?|cottages?|cabins?/], ['lighthouse', /lighthouses?/],
  ['crescent', /crescent moon/], ['moon', /moon/], ['planet', /planets?|(?<!red )earth/], ['sunset', /sunset/],
  ['stars', /stars?|starry/], ['mountain', /mountains?|peaks|summit/],
  ['sunrise', /sunrise/], ['sun', /sun/], ['pines', /pines|pine trees?/],
  ['forest', /forest|woodland/], ['sea', /sea|ocean|surf/], ['beach', /beach/],
  ['lake', /lakes?/], ['river', /rivers?/], ['water', /water/], ['snow', /snow|snowy/],
  ['train', /trains?/], ['piano', /piano/], ['guitar', /guitars?/], ['rainbow', /rainbow/],
  ['lightning', /lightning/], ['tree', /trees?/], ['cloud', /clouds?/], ['village', /village/],
  ['lotus', /lotus/], ['rose', /roses/], ['blossom', /blossoms?/], ['flowers', /flowers?/],
  ['wreath', /wreath/], ['leaves', /leaves(?! (?:a |the |room|space|its |open))/], ['particles', /specks|particles|dust|sparkles|sparks/],
  ['branch', /branches|branch/], ['wings', /wings/], ['petals', /petals/],
  ['berries', /berries/], ['ribbon', /ribbons?/], ['balloons', /balloons?/],
  ['neon', /neon/], ['ring', /rings?(?! (?:the |this |a |each |both ))/],
].map(([key, re]) => [key, new RegExp('\\b(?:' + re.source + ')\\b', 'i')])

// Limit typography tags to a modifier of digits or the clock itself. A broad
// river, a slanted branch or a heavy cloud must not change the type description.
const numeral = (words) => new RegExp('\\b(?:' + words + ') (?:[a-z-]+ ){0,2}(?:time|hours?|minutes?|digits?|numbers?|numerals?|figures?|clock)\\b','i')
const accents = [
  ['zero', /\bslashed zero(?:es|s)?\b/i], ['chn', /\bChinese (?:text|characters|labels|date)/i],
  ['teddy', /\bteddy bear\b/i], ['whiskers', /\bwhiskers\b/i],
  ['crown', /\b(?:a|green|gold|small|tiny) crown (?:sits|floats|above|over|tops)/i],
  ['big', numeral('oversized')], ['ornament', /\bornaments\b/i],
  ['stencil', numeral('stencil')], ['datebreak', /\b(?:digits|numbers|figures|time) (?:divided|separated) by (?:the |a |a tiny yellow )?date\b/i],
  ['twinkle', /\bsparks|points of light|tiny stars\b/i],
  ['column', /\bcolumn of (?:\w+ ){0,2}(?:readings|symbols|icons|indicators|values|data)\b/i],
  ['divider', /\bdividers?\b/i], ['overlap', /\b(?:petals|brushstrokes|digits|numbers) overlap(?:s|ping)?\b/i],
  ['arcs', /\barcs?\b/i],
  ['roman', /\bRoman (?:numerals?|figures?|markers?)/i],
  ['minute', /\bminute (?:marks|track|ticks|scale|dots|markers)/i],
  ['subdial', /\bsub[- ]?dials?\b/i], ['batons', /\bbatons?\b/i],
  ['ticks', /\bticks\b/i], ['brush', /\bbrush[- ]?strokes?\b/i],
  ['watercolor', /\bwatercolou?r\b/i], ['pixel', /\bpixel(?:s|ated)?\b/i],
  ['handwritten', /\bhandwritten\b/i], ['serif', numeral('serif')],
  ['italic', numeral('italic|slanted|sloping')], ['script', numeral('script|cursive')],
  ['outline', numeral('outlined|outline|hollow')], ['segmented', numeral('segmented|seven-segment')],
  ['tall', numeral('tall')], ['bold', numeral('heavy|thick|bold|chunky')],
  ['narrow', numeral('narrow')], ['slim', numeral('thin|slender|slim|fine')],
  ['wide', numeral('wide|broad')], ['rounded', numeral('rounded|round')],
  ['squared', numeral('squared|square|angular|blocky')], ['big', numeral('large|huge|giant|big')],
  ['hexagon', /\bhexagon(?:s|al)?\b/i], ['triangle', /\btriang(?:le|les|ular)\b/i],
  ['drops', /\bdroplets\b/i], ['horizon', /\bhorizon\b/i],
  ['dots', /\bdots\b/i],
  ['stripes', /\bstripes\b/i], ['texture', /\btexture[ds]?\b/i],
  ['translucent', /\btranslucent\b/i], ['shadows', /\bshadows?\b/i], ['glow', /\bglow(?:s|ing)?\b/i], ['stems', /\bstems\b/i],
]

const canonicalName = value => value.trim().toLowerCase().replace(/\s+/gu,' ')
const kind = clock => ['a','h','o'].includes(clock) ? clock : clock.startsWith('s') ? 'stacked' : 'digital'

function titleHints(face) {
  const hints = []
  if (!['type','panel','digital','ring'].includes(face.motif)) hints.push('art.' + face.motif)
  if (face.detail) hints.push('art.' + face.detail)
  if (face.accent) hints.push('art.' + face.accent)
  const colors = [...face.colors].map(c => 'ink.' + c)
  const marks = [...'zwthscfbd'].filter(key => face.marks.includes(key)).map(c => 'mark.' + c)
  hints.push(...colors.slice(1).filter(c => c !== 'ink.w' && c !== 'ink.k'))
  if (!['a','h','o','u'].includes(face.clock)) hints.push('clock.' + face.clock)
  const pairs = marks.flatMap((key,i)=>marks.slice(i+1).map(other=>key+' '+other))
  hints.push(...colors, ...marks, colors.slice(0,2).join(' '), colors.join(' '), ...pairs)
  return [...new Set(hints.filter(Boolean))]
}

export function describeFaces(faces) {
  const groups = Map.groupBy(faces, face => canonicalName(face.name) + '\n' + kind(face.clock))
  for (const group of groups.values()) {
    for (const face of group) {
      const detail = details.find(([key, re]) => key !== face.motif &&
        !(face.motif === 'moon' && key === 'crescent') && re.test(face.lead))
      if (detail) face.detail = detail[0]
      const accent = accents.find(([key,re]) => key !== face.motif && key !== face.detail &&
        !(key === 'twinkle' && (face.detail === 'particles' || face.motif === 'stars')) && re.test(face.lead))
      if (accent) face.accent = accent[0]
    }
    if (group.length === 1) continue
    const composition = face => [face.clock, face.motif, face.detail, face.colors].join('/')
    for (const subset of Map.groupBy(group, composition).values()) {
      if (subset.length < 2) continue
      for (const face of subset) face.emphasizeFields = true
    }
    const candidates = new Map(group.map(face => [face, titleHints(face)]))
    const used = new Set()
    for (const [face, choices] of candidates) {
      const distinctive = choices.find(key => !group.some(other => other !== face && candidates.get(other).includes(key)))
      const qualifier = distinctive || choices.find(key => !used.has(key))
      if (qualifier) {
        used.add(qualifier)
        face.qualifier = qualifier
      }
    }
  }
  const visual = face => [face.clock,face.motif,face.detail,face.accent,face.colors].join('/')
  for (const group of Map.groupBy(faces,visual).values()) {
    if (group.length < 2) continue
    for (const face of group) {
      face.emphasizeFields = true
      const ordered = [...'zwftchbsd'].filter(code => face.marks.includes(code))
      // The shortest ordered subset which distinguishes these actual previews.
      for (let limit = 1; limit <= ordered.length; limit++) {
        const candidate = ordered.slice(0,limit).join('')
        if (group.some(other => other !== face && [...'zwftchbsd'].filter(c => other.marks.includes(c)).slice(0,limit).join('') === candidate)) continue
        face.focus = candidate
        break
      }
    }
  }
  return faces
}

export function prepareFaces(catalog, lines, evidence) {
  const notes = new Map()
  const t = translator('en')
  for (const line of lines) {
    const [key, fingerprint, clock, motif, colors, marks, lead, digest, zh, extra] = line.split('|')
    if (!/^[1-9]\d*$/.test(key) || !/^[0-9a-f]{20}$/.test(fingerprint)
      || !/^(t|b|m|l|r|tl|tr|bl|br|sl|sr|s|x|a|h|u|o)$/.test(clock)
      || !/^[a-z]+$/.test(motif) || !/^[kwsgbctproyavnhemil]{2,3}$/.test(colors)
      || !/^([dhsbczwtf]{1,9}|-)$/.test(marks) || !lead?.endsWith('.') || extra !== undefined
      || (digest !== undefined && !/^[a-f0-9]{64}$/.test(digest))
      || (zh !== undefined && !/[\u4e00-\u9fff].*。$/.test(zh))
      || new Set(colors).size !== colors.length || new Set(marks).size !== marks.length) {
      throw Error('Invalid face observation ' + key)
    }
    if (notes.has(Number(key))) throw Error('Duplicate face observation ' + key)
    t('clock.' + clock)
    t('art.' + motif)
    for (const color of colors) t('ink.' + color)
    if (marks !== '-') for (const field of marks) t('mark.' + field)
    topicFor({ motif })
    notes.set(Number(key), { fingerprint, digest, clock, motif, colors, marks: marks === '-' ? '' : marks, lead, ...(zh ? {zh} : {}) })
  }
  const faces = [], stale = [], missing = []
  for (const card of catalog) {
    if (card.isDeleted || Number(card.publiclyVisible ?? 1) !== 1 || Number(card.isActive ?? 1) !== 1 ||
        card.gameKey || card.storeVisibility === 'HIDDEN') continue
    const id = card.appId, note = notes.get(id)
    if (!note) { missing.push(id); continue }
    const proof = evidence?.get(id)
    if (note.fingerprint !== identity(card) ||
        (evidence && (!note.digest || note.digest !== proof?.sha256 || imageFor(card) !== proof?.url))) {
      stale.push(id)
      continue
    }
    const { fingerprint, digest, ...content } = note
    faces.push({ id, name: card.name.trim(), designId: card.designId, image: imageFor(card), ...content })
  }
  return { faces: describeFaces(faces.sort(compareId)), missing, stale }
}

const family = clock => ['a','h','o'].includes(clock) ? clock : 'digital'
const overlap = (a, b) => {
  let count = 0
  for (const key of a) if (b.includes(key)) count++
  return count
}

// Prefer comparable compositions. A rare subject can still have a meaningful
// alternative in the same family without a forced link to the next alphabetic group.
const themes = [
  'fox wolf lion leopard tiger lynx', 'deer horse zebra cow giraffe elephant bear monkey panda koala',
  'alpaca goat boar bison deer cow horse zebra', 'bison bear wolf lion',
  'cat dog rabbit mouse pig hamster paw', 'hedgehog squirrel capybara raccoon rabbit fox bear koala panda',
  'bird peacock swan flamingo owl penguin feathers', 'bird butterfly bee flowers',
  'fish turtle whale otter dolphin shark penguin seal jellyfish octopus crab starfish seahorse coral',
  'crocodile frog snake lizard dinosaur dragon', 'insect bee beetle snail ant butterfly spider scorpion',
  'flowers blossom wreath rose lotus leaves meadow tree bamboo cactus mushroom',
  'beach sea water lighthouse boat lake anchor surfing', 'pebbles water lotus bamboo buddha',
  'mountain forest landscape village cloud sunset sunrise lightning volcano hiking camping climbing',
  'astronaut moon planet stars space alien', 'panel grid ring type geometry gears',
  'abstract geometry neon particles rainbow glass mandala ring crystal', 'hearts ribbon rose celebration balloons',
  'skull ghost spider bat pumpkin zombie', 'christmas santa snowman snowflake gnome deer wreath penguin',
  'skiing cycling running football basketball tennis sports surfing snowboarding hiking climbing',
  'skiing snowboarding snowflake mountain', 'music piano guitar headphones notes violin dancer', 'cinema film portrait book',
  'beer wine drink celebration', 'orange apple berries grapes cherries lemon fruit chestnut', 'train tram aircraft car motorcycle city map',
  'robot gaming cartoon unicorn', 'eye portrait',
]
const peersByTheme = new Map()
for (const line of themes) {
  const keys = line.split(' ')
  for (const key of keys) {
    if (!peersByTheme.has(key)) peersByTheme.set(key, new Set())
    for (const peer of keys) peersByTheme.get(key).add(peer)
  }
}
function similarity(a,b) {
  const subject = a.motif === b.motif ? 45
    : a.motif === b.detail || b.motif === a.detail ? 26
    : peersByTheme.get(a.motif)?.has(b.motif) ? 21 : 0
  return subject + (a.motif !== b.motif && sharesTopic(a,b) ? 9 : 0) + (a.detail && a.detail === b.detail ? 6 : 0)
    + 10 * Number(family(a.clock) === family(b.clock)) + 5 * Number(a.clock === b.clock)
    + 3 * overlap(a.colors, b.colors) + overlap(a.marks, b.marks)
    - 6 * Number(a.name.toLowerCase() === b.name.toLowerCase())
}

// A group with many incoming links can still be isolated from every collection.
// Keep a path from the editorial selections and use spare comparison slots for
// the closest member of any remaining group. Never sacrifice the only link in.
function linkFromCollections(ordered, picks, incoming, selections) {
  const roots = new Set(selections)
  const queue = ordered.filter(face => roots.has(face.id))
  if (!queue.length) return
  const depth = new Map(queue.map(face => [face.id, 0]))
  const paths = new Set()
  let head = 0
  function visit(source, edge) {
    if (depth.has(edge.peer.id)) return
    paths.add(edge)
    depth.set(edge.peer.id, depth.get(source.id)+1)
    queue.push(edge.peer)
  }
  function expand() {
    while (head < queue.length) {
      const source = queue[head++]
      for (const edge of picks.get(source.id)) visit(source, edge)
    }
  }
  expand()
  for (const target of ordered) {
    if (depth.has(target.id)) continue
    let best
    for (const source of queue) {
      const list = picks.get(source.id)
      const index = list.findLastIndex(edge => !paths.has(edge) && incoming.get(edge.peer.id) > 1)
      if (index < 0) continue
      const score = similarity(source, target)
      const value = score - 2 * depth.get(source.id) - 0.2 * list[index].score - (index ? 0 : 30)
      if (!best || value > best.value) best = { value, list, index, source, score }
    }
    if (!best) throw Error('No comparison link available for ' + target.id)
    const { source, list, index, score } = best
    const removed = list[index].peer.id
    const edge = { peer: target, score }
    list[index] = edge
    list.sort((a,b) => b.score - a.score)
    incoming.set(removed, incoming.get(removed)-1)
    incoming.set(target.id,incoming.get(target.id)+1)
    visit(source, edge)
    expand()
  }
}

export function relatedFaces(rows, selections = []) {
  const ordered = [...rows].sort(compareId)
  const groups = Map.groupBy(ordered, x => x.motif)
  const incoming = new Map(ordered.map(face => [face.id, 0]))
  const picks = new Map()
  for (const face of ordered) {
    const siblings = groups.get(face.motif)
    const pool = siblings.length >= 5 ? siblings : ordered
    const best = pool.filter(peer => peer.id !== face.id)
      .map(peer => ({ peer, score: similarity(face,peer) }))
      .sort((a,b) => b.score - a.score || incoming.get(a.peer.id) - incoming.get(b.peer.id) || compareId(a.peer,b.peer))
      .slice(0,3)
    picks.set(face.id, best)
    for (const { peer } of best) incoming.set(peer.id, incoming.get(peer.id)+1)
  }

  // Give each orphan a position on its closest suitable page. Prefer replacing
  // the last comparison and never remove another product's only incoming link.
  for (const target of ordered) {
    if (incoming.get(target.id)) continue
    let change
    for (const source of ordered) {
      if (source === target) continue
      const list = picks.get(source.id)
      const position = list.findLastIndex(x => incoming.get(x.peer.id) > 1)
      if (position < 0) continue
      const score = similarity(source,target)
      const value = score + 3 * position
      if (!change || value > change.value) change = { list, position, value, score }
    }
    if (change) {
      const { list, position, score } = change
      const replaced = list[position].peer.id
      list[position] = { peer: target, score }
      list.sort((a,b) => b.score - a.score)
      incoming.set(replaced, incoming.get(replaced)-1)
      incoming.set(target.id, 1)
    }
  }
  linkFromCollections(ordered, picks, incoming, selections)
  return ordered.map(face => ({
    ...face,
    related: picks.get(face.id).map(({ peer: { id, name, image, clock, colors, motif, detail, accent, lead, zh } }) =>
      ({ id, name, image, clock, colors, motif, detail, accent, lead, zh })),
  }))
}

// Drafts can point to public comparisons. No public record ever points back.
export function draftComparisons(face, published) {
  return published.map(peer => ({ peer, score: similarity(face, peer) }))
    .sort((a,b) => b.score - a.score || compareId(a.peer,b.peer))
    .slice(0,3)
    .map(({ peer: { id,name,image,clock,motif,detail,accent,colors,lead,zh } }) =>
      ({ id,name,image,clock,motif,detail,accent,colors,lead,zh }))
}

export function collectionLinks(face, collections) {
  const guides = new Set()
  if (face.clock === 'a' || face.clock === 'h') guides.add('analog-garmin-watch-faces')
  if (face.motif === 'running') guides.add('garmin-watch-faces-for-running')
  if (['mountain','forest','landscape','meadow','beach','sea','lake'].includes(face.motif)) guides.add('outdoor-garmin-watch-faces')
  if (face.marks.length >= 4 && ['panel','ring','type','grid'].includes(face.motif)) guides.add('data-rich-garmin-watch-faces')
  if (face.marks.length <= 1 && ['type','ring'].includes(face.motif)) guides.add('best-minimalist-garmin-watch-faces')
  // Never infer a display technology or a particular model from colors alone.
  const featured = collections.filter(c => c.products.some(p => p.appId === face.id))
  return [...new Set([...featured, ...collections.filter(c => guides.has(c.slug))])]
    .slice(0,2).map(({ slug, title }) => ({ slug, title }))
}

// An explicit English file may supplement the checked-in observations. Only
// design-bound copy may take precedence over a reviewed English introduction.
async function englishCopy(catalog, missing) {
  const file = process.env.WRISTO_SEO_COPY
  const copy = new Map()
  if (!file) return copy
  const input = JSON.parse(await readFile(file, 'utf8'))
  if (!input || typeof input !== 'object' || Array.isArray(input) || !Object.keys(input).length) {
    throw Error('Empty or invalid English copy snapshot')
  }
  const byId = new Map(catalog.map(card => [card.appId, card]))
  const gaps = new Set(missing)
  for (const [key, row] of Object.entries(input)) {
    const card = byId.get(Number(key))
    const bound = row?.designId !== undefined
    if (!card) {
      if (bound) throw Error('Missing public product for English copy ' + key)
      continue
    }
    if (row?.id !== card.appId || String(row.id) !== key ||
        ![row.title, row.description, row.body].every(s => typeof s === 'string' && s.trim())) {
      throw Error('Invalid English copy ' + key)
    }
    if (row.name !== card.name.trim() || !row.image || row.image !== imageFor(card) ||
        (bound && (typeof row.designId !== 'string' || !row.designId.trim() || row.designId !== card.designId))) {
      if (bound) throw Error('Stale English copy ' + key)
      continue
    }
    if (bound || gaps.has(row.id)) {
      copy.set(row.id, { title: row.title.trim(), description: row.description.trim(), body: row.body.trim() })
    }
  }
  return copy
}

export async function writeEditorial(dist, catalog) {
  let evidence
  if (process.env.SEO_SNAPSHOT_DIR && process.env.SEO_STRICT === '1') {
    const proof = path.resolve(process.env.SEO_SNAPSHOT_DIR, '../report/art.json')
    evidence = new Map(JSON.parse(await readFile(proof,'utf8')).map(row => [row.id,row]))
  }
  const { faces, stale, missing } = prepareFaces(catalog, await readNotes(), evidence)
  if (stale.length || missing.length) {
    const message = '[seo] Changed designs: ' + stale.join(',') + ' | Awaiting review: ' + missing.join(',')
    if (process.env.SEO_STRICT === '1') throw Error(message)
    console.warn(message.slice(0, 500))
  }
  const standalone = new Set([...missing, ...stale])
  const eligible = new Set([...standalone, ...faces.map(face => face.id)])
  const english = await englishCopy(catalog.filter(card => eligible.has(card.appId)), missing)
  // All suffixes must resolve to JSON, including empty ones. Without a file
  // the hosting fallback returns app.html with a misleading 200 status.
  const shards = Array.from({ length: 100 }, () => ({}))
  function add(entry) {
    shards[entry.id % 100][entry.id] = entry
  }
  const collections = JSON.parse(await readFile(new URL('../collections.json', library), 'utf8'))
  const selections = collections.flatMap(c => c.products.map(p => p.appId))
  const enriched = relatedFaces(faces, selections).map(face => ({
    ...face, collections: collectionLinks(face, collections), topic:topicFor(face),
  }))
  for (const face of enriched) add({ ...face, english: english.get(face.id) })
  for (const card of catalog) {
    const text = english.get(card.appId)
    if (text && standalone.has(card.appId)) {
      add({ id: card.appId, name: card.name.trim(), image: imageFor(card), designId: card.designId, ...text })
    }
  }
  const count = shards.reduce((sum, shard) => sum + Object.keys(shard).length, 0)
  if (catalog.length && !count) throw Error('No matching editorial copy for the public catalog')
  const dir = path.join(dist, 'face-copy')
  await mkdir(dir, { recursive: true })
  await Promise.all(shards.map((shard, i) => writeFile(path.join(dir, String(i).padStart(2, '0')+'.json'), JSON.stringify(shard))))
  console.log('[seo] Reviewed watch faces:', faces.length, '| English copy:', english.size, '| Total:', count)
  return enriched
}
