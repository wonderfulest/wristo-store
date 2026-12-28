import type { FaceRecord } from './editorial.js'

// Each term names visible artwork. It mustn't imply a sensor, model or mode.
const subjects: Record<string, string> = {
  flowers:'Floral', blossom:'Blossom', wreath:'Wreath', rose:'Rose', lotus:'Lotus',
  mountain:'Mountain', landscape:'Landscape', moon:'Moon', sea:'Ocean', beach:'Beach',
  astronaut:'Astronaut', space:'Space', stars:'Starry Sky', butterfly:'Butterfly',
  tree:'Tree', bamboo:'Bamboo', leaves:'Leaf', meadow:'Meadow',
  planet:'Planet', peacock:'Peacock', city:'Cityscape', wolf:'Wolf', panda:'Panda',
  portrait:'Portrait', skull:'Skull', cat:'Cat', rabbit:'Rabbit', deer:'Deer',
  dog:'Dog', horse:'Horse', bird:'Bird', turtle:'Turtle', whale:'Whale', fox:'Fox',
  tiger:'Tiger', dragon:'Dragon', dolphin:'Dolphin', lion:'Lion', fish:'Fish',
  abstract:'Abstract', geometry:'Geometric', neon:'Neon', sunset:'Sunset',
  snowflake:'Snowflake', snowman:'Snowman', santa:'Santa', christmas:'Christmas',
  pumpkin:'Pumpkin', ghost:'Ghost', cartoon:'Cartoon', forest:'Forest', grid:'Grid',
  rainbow:'Rainbow', mandala:'Mandala', boat:'Boat', owl:'Owl', jellyfish:'Jellyfish',
  cycling:'Cycling Art', running:'Running Art', hiking:'Hiking Art', camping:'Camping',
}

export function englishHeading(face: FaceRecord, name: string, base: string, qualifier: string) {
  const label = qualifier ? name + ' (' + qualifier + ')' : name
  const watch = /\bwatch\s*face\b/i.test(label)
  const brand = /\bgarmin\b/i.test(label)
  if (brand && watch) return label
  if (label.length > 44 || watch) return brand ? label : label + ' – Garmin'
  const subject = subjects[face.motif]
  if (!qualifier && !brand && base.startsWith('Digital') && subject &&
      !name.toLowerCase().includes(subject.split(' ')[0].toLowerCase())) {
    const titled = name + ' – ' + subject + ' Watch Face for Garmin'
    if (titled.length <= 60) return titled
  }
  const suffix = brand ? base.replace('Garmin ', '') : base
  return label + ' – ' + suffix
}

// Name a useful combination shown in the actual preview, separately from the
// complete field list. Avoid repeating a reading called out in the art note.
export function englishReading(face: FaceRecord) {
  const {lead, marks, clock} = face
  const both = (a:string,b:string) => marks.includes(a) && marks.includes(b)
  const quiet = (pattern:RegExp) => !pattern.test(lead)
  if (clock === 'o') return ''
  if (both('w','t') && quiet(/weather|temperature/i))
    return 'The weather symbol and temperature sit on the same screen, handy when you’re deciding what to wear.'
  if (both('s','f') && quiet(/floors|steps/i))
    return 'The preview separates steps from floors climbed, so a walk and a flight of stairs have their own counts.'
  if (both('z','b') && quiet(/seconds|battery/i))
    return 'The preview includes both a seconds readout and a battery indicator.'
  if (marks.includes('z') && quiet(/seconds/i)) return 'A separate seconds reading lets you check the moment a minute changes.'
  if (marks.includes('w') && quiet(/weather/i)) return 'A weather symbol adds a quick reference before you head out.'
  if (marks.includes('t') && quiet(/temperature|degrees/i)) return 'The preview includes a temperature reading alongside the time.'
  if (both('s','c') && quiet(/calories|steps/i)) {
    if (clock === 'a') return 'The hands tell the time, while the smaller readings cover steps and calories.'
    if (clock.startsWith('s')) return 'Steps and calories share the dial with the two rows of time.'
    if (clock === 't') return 'A look beyond the top line gives you the step count and calories.'
    if (clock === 'm') return 'The clock takes the center, with steps and calories also in view.'
    return 'The preview pairs your step count with a calorie reading for a quick check after a walk.'
  }
  if (both('h','s') && quiet(/steps|pulse|heart rate/i)) {
    if (clock === 'h') return 'Both ways of reading the time leave space for heart rate and steps.'
    if (clock === 'a') return 'The analog layout also makes room for heart rate and steps.'
    if (clock === 'x') return 'The split layout keeps the step count and heart rate on the same screen.'
    if (clock.startsWith('s')) return 'Beyond the stacked digits, the preview shows heart rate and a running total of steps.'
    if (both('b','d') && quiet(/battery/i)) return 'You can check steps and heart rate together, with the battery level also in view.'
    return 'The preview pairs a step total with heart rate, useful for a quick check at the end of a walk.'
  }
  if (both('h','b') && quiet(/pulse|heart rate|battery/i))
    return 'The preview makes room for both the heart rate reading and the watch’s remaining charge.'
  if (both('s','b') && quiet(/steps|battery/i))
    return 'The step total and battery reading are visible together in the preview.'
  if (marks.includes('b') && quiet(/charge|battery/i)) return 'A battery indicator lets you check the remaining charge from the dial.'
  if (marks.includes('h') && quiet(/pulse|heart/i)) return 'The preview also includes a heart rate reading.'
  if (marks.includes('s') && quiet(/step/i)) return 'The step total is visible alongside the time in the preview.'
  if (marks.includes('d') && quiet(/date|weekday|calendar|day of|month/i)) return 'The dial includes a small calendar detail for a quick day check.'
  return ''
}
