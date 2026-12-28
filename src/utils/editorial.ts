/// <reference lib="es2021.intl" />
import { faceLanguage, faceLocales, translator } from '../content/watch-faces/words.js'
import { canIndexFace } from './productSearch.js'
import { localizeProduct } from './productLocalization.js'
import { englishHeading, englishReading } from './faceEnglish.js'
import type { ProductVO } from '../types/product.js'

type Language = typeof faceLocales[number]
type Phrase = ReturnType<typeof translator>
type Product = Partial<ProductVO>
interface Identity {
  id: number
  image: string
  name: string
}
interface SimilarFace extends Identity {
  clock: string
  motif: string
  detail?: string
  accent?: string
  colors: string
  lead: string
  zh?: string
}
export interface FaceRecord extends SimilarFace {
  designId: string
  english?: Pick<Editorial, 'title' | 'description' | 'body'>
  marks: string
  related: SimilarFace[]
  qualifier?: string
  emphasizeFields?: boolean
  focus?: string
  collections?: { slug: string; title: string }[]
  topic?: { href: string; text: string }
}

export interface FaceSection {
  locale: Language
  alt: string
  subject: string
  features: { label: string; text: string }[]
  scenes: string[]
  questions: { question: string; answer: string }[]
  related: { name: string; href: string; image: string; alt: string; summary: string }[]
  links: { href: string; text: string }[]
  headings: { details: string; wear: string; similar: string; faq: string; more: string }
  alternates: { lang: string; href: string }[]
}

export interface Editorial extends Identity {
  designId?: string
  title: string
  description: string
  body: string
  section?: FaceSection
}

export type EditorialRecord = FaceRecord | Editorial

function kind(clock: string) {
  if (clock === 'a') return 'analog'
  if (clock === 'h') return 'hybrid'
  if (clock === 'o') return 'art'
  return clock.startsWith('s') ? 'stacked' : 'digital'
}

const occasion: Record<string,string> = {
  christmas:'holiday', santa:'holiday', ghost:'halloween', pumpkin:'halloween', zombie:'halloween',
  blossom:'bloom', flowers:'bloom', lotus:'bloom', rose:'bloom',
  moon:'sky', planet:'sky', space:'sky', stars:'sky',
  mountain:'forest', hiking:'forest', camping:'forest', forest:'forest',
  landscape:'nature', meadow:'nature', beach:'coast', sea:'coast',
  cat:'pet', dog:'pet', rabbit:'pet', cycling:'cycle', running:'run',
}
function useCases(face: FaceRecord) {
  const cases = new Set<string>()
  if (face.clock === 'o') return ['art']
  if (occasion[face.motif]) cases.add(occasion[face.motif])
  if (face.clock === 'a') cases.add('hands')
  if (face.clock === 'h') cases.add('dual')
  if (face.marks.includes('w')) cases.add('weather')
  else if (face.marks.includes('t')) cases.add('temp')
  if (face.marks.includes('z')) cases.add('seconds')
  if (face.clock.startsWith('s')) cases.add('stack')
  if (face.clock === 'm' && face.marks.length >= 3) cases.add('focus')
  if (face.marks.includes('s')) cases.add(face.marks.includes('h') && !cases.size ? 'activity' : 'walk')
  if (face.marks.includes('b')) cases.add('travel')
  if (face.marks.includes('d')) cases.add('desk')
  if (!cases.size) cases.add('art')
  return [...cases].slice(0, 2)
}

export const localPath = (locale: string, path: string) => locale === 'en' ? path : '/' + locale + path

const alternatePaths = (path: string) => [
  ...faceLocales.map(lang => ({ lang, href: localPath(lang, path) })),
  { lang: 'x-default', href: path },
]

const modelPriority = ['fr965','venu3','fenix7','fr265','venu3s','fr970','epix2','vivoactive5']
function examples(product: ProductVO | Product) {
  const devices = (product.devices || []).filter(d => d.displayName?.trim())
  const priority = (key: string) => {
    const i = modelPriority.indexOf(key)
    return i === -1 ? modelPriority.length : i
  }
  return [...new Set(devices.sort((a,b) => priority(a.deviceId) - priority(b.deviceId))
    .map(d => d.displayName.trim().replace(/[®™]/g, '')))].slice(0, 3)
}

const lists = new Map<string, Intl.ListFormat>()
function join(values: string[], locale: Language) {
  if (!lists.has(locale)) lists.set(locale, new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }))
  return lists.get(locale)!.format(values)
}

function describe(face: SimilarFace, locale: Language, t: Phrase) {
  const clock = t('clock.' + face.clock)
  const art = join([face.motif, face.detail, face.accent].filter(Boolean).map(key => t('art.' + key)), locale)
  const palette = join([...face.colors].map(code => t('ink.' + code)), locale)
  return { name: face.name, clock, art, palette, lead: face.lead }
}

export function faceSection(record: FaceRecord, locale: Language, product: Product): Editorial {
  const t = translator(locale)
  const name = localizeProduct(product, locale).name?.trim() || record.name
  const parts = { ...describe(record, locale, t), name }
  const { art, palette, clock, lead } = parts
  const fields = join([...record.marks].map(code => t('mark.' + code)), locale)
  const term = record.qualifier ? join(record.qualifier.split(' ').map(k => t(k)), locale) : ''
  const qualifier = term && term[0].toLocaleUpperCase(locale) + term.slice(1)
  const type = t('kind.' + kind(record.clock))
  const label = qualifier ? name + ' (' + qualifier + ')' : name
  const title = name.length > 60 ? name : locale === 'en' ? englishHeading(record, name, type, qualifier)
    : label + ' – ' + (label.length + type.length > 65 ? 'Garmin' : type)
  const emphasize = !!fields && record.emphasizeFields
  const localLead = locale === 'zh' ? record.zh : undefined
  const base = t('meta', { ...parts, fields })
  const focus = record.focus ? join([...record.focus].map(code => t('mark.' + code)), locale) : fields
  const compact = [name + ' · Garmin', art, clock, palette, emphasize && focus].filter(Boolean).join(' · ')
  const shorter = compact.length > 160 && emphasize ? [name + ' · Garmin',art,clock,focus].join(' · ') : compact
  const description = localLead ? name + ' Garmin 表盘。' + localLead
    : locale === 'en' ? base : emphasize || base.length > 160 ? shorter : base
  const observed = locale === 'en' ? englishReading(record) : fields ? t('observed', {fields}) : ''
  const reading = t('reading.' + record.clock,{name})
  const body = [localLead || t('body', {...parts,reading}), observed].filter(Boolean).join(locale === 'zh' || locale === 'ja' ? '' : ' ')
  const subject = [name, art, clock, palette, emphasize && fields].filter(Boolean).join(' · ')
  const alt = locale === 'en' ? name + ' — ' + lead : localLead ? name + ' · ' + localLead : subject
  const related = record.related.map(peer => {
    const other = describe(peer, locale, t)
    return { name: peer.name, href: localPath(locale, '/app/' + peer.id), image: peer.image,
      alt: [peer.name, other.art, other.clock, other.palette].join(' · '),
      summary: locale === 'en' ? peer.lead : (locale === 'zh' && peer.zh) || [other.art, other.clock, other.palette].join(' · ') }
  })
  const questions = []
  if (fields) questions.push({ question: t('q.field', {name}), answer: t('a.field', {fields}) })
  const models = join(examples(product), locale)
  questions.push({ question: t('q.model', {name}), answer: models ? t('a.model', {models}) : t('a.unknown') })
  if (product.publiclyVisible && 'garminStoreUrl' in product && !product.garminStoreUrl?.trim()) {
    questions.push({ question: t('q.store', {name}), answer: t('a.store') })
  }
  if (record.related.length) questions.push({ question: t('q.compare', {name}),
    answer: t('a.compare', describe(record.related[0], locale, t)) })
  const links = [
    ...(record.topic ? [record.topic] : []),
    ...(record.collections || []).map(c => ({ href: '/collections/' + c.slug, text: c.title })),
    { href: '/collections', text: t('more') },
    { href: localPath(locale, '/support'), text: t('help') },
  ]
  return {
    id: record.id, name, image: record.image, title: title.length <= 54 ? title + ' | Wristo' : title,
    description: description.length > 160 && locale === 'en' && lead.length <= 160 ? lead : description,
    body,
    section: {
      locale, alt, subject, questions, related, links,
      alternates: alternatePaths('/app/' + record.id),
      features: [
        { label: t('layout'), text: clock },
        { label: t('design'), text: art },
        { label: t('palette'), text: palette },
        ...(fields ? [{ label: t('visible'), text: fields }] : []),
      ],
      scenes: useCases(record).map(key => t('use.' + key)),
      headings: { details: t('details'), wear: t('wear'), faq: t('faq', {name}), similar: t('similar'), more: t('more') },
    },
  }
}

export function matchesFace(copy: EditorialRecord | undefined, product: Product, lang = 'en'): Editorial | undefined {
  if (!copy || !canIndexFace(product) || copy.id !== Number(product.appId) || copy.name !== product.name?.trim()
      || copy.image !== (product.garminImageUrl || product.rawImageUrl || product.fallbackImageUrl)) return
  if (!('lead' in copy)) {
    if (copy.designId !== undefined && copy.designId !== product.designId) return
    return lang === 'en' ? copy : undefined
  }
  if (copy.designId !== product.designId) return
  const article = faceSection(copy, faceLanguage(lang), product)
  return lang === 'en' && copy.english ? { ...article, ...copy.english } : article
}

export async function loadEditorial(id: string, origin: string, load = fetch): Promise<EditorialRecord | undefined> {
  if (!/^[1-9]\d{0,17}$/.test(id)) return
  try {
    const result = await load(new URL('/face-copy/' + id.slice(-2).padStart(2, '0') + '.json', origin), {
      signal: AbortSignal.timeout(2500), redirect: 'error',
    })
    if (!result.ok || !result.headers.get('content-type')?.includes('application/json')) return
    return (await result.json())[id]
  } catch {
    return
  }
}
