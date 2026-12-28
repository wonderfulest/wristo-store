import test from 'node:test'
import assert from 'node:assert/strict'
import { identity, prepareFaces, relatedFaces } from '../scripts/editorial.mjs'

const card = (appId, extra = {}) => ({
  appId, designId: 'design-' + appId, name: 'Face ' + appId,
  garminImageUrl: 'https://cdn.wristo.io/hero/' + appId + '.png',
  ...extra,
})
const note = (x, motif = 'mountain', clock = 'm', ink = 'kw') =>
  [x.appId, identity(x), clock, motif, ink, 'ds', 'A bright ridge crosses the sky beneath a broad clock on face ' + x.appId + '.'].join('|')

test('only active public designs with current evidence enter the library', () => {
  const cards = [card(1), card(2, { isActive: 0 }), card(3, { isDeleted: 1 }),
    card(4, { publiclyVisible: false }), card(5, { gameKey: 'game' }), card(6), card(7), card(8),
    card(9, { garminImageUrl: '', fallbackImageUrl: 'https://cdn.wristo.io/screenshot/9.png' })]
  const notes = cards.map(x => note(x))
  cards[5].name = 'Renamed'
  cards[6].garminImageUrl = 'https://cdn.wristo.io/hero/new.png'
  cards[7].designId = 'changed'
  const { faces, stale } = prepareFaces(cards, notes)
  assert.deepEqual(faces.map(x => x.id), [1,9])
  assert.deepEqual(stale, [6,7,8])
  assert.equal(faces[1].image, cards[8].fallbackImageUrl)
  assert.throws(() => prepareFaces(cards, [...notes, notes[0]]), /Duplicate/)
  assert.throws(() => prepareFaces(cards, ['invalid']), /Invalid/)
})

test('recommendations favor the same subject and preserve a path to every product', () => {
  const cards = Array.from({ length: 10 }, (_,i) => card(i+1))
  const { faces } = prepareFaces(cards, cards.map((x,i) =>
    note(x, i % 2 ? 'mountain' : 'cat', i < 5 ? 'b' : 't', i % 3 ? 'kg' : 'kp')))
  const linked = relatedFaces(faces)
  const reached = new Set()
  for (const face of linked) {
    assert.equal(face.related[0].motif, face.motif)
    assert.equal(new Set(face.related.map(x => x.id)).size, 3)
    for (const item of face.related) {
      assert.notEqual(item.id, face.id)
      reached.add(item.id)
    }
  }
  assert.equal(reached.size, cards.length)
  assert.deepEqual(relatedFaces([...faces].reverse()).sort((a,b) => a.id-b.id), linked)
})

test('one-off themes compare neighboring subjects before matching unrelated colors', () => {
  const subjects = ['anchor','boat','skull','flowers','cat','lion','sea','lighthouse']
  const cards = subjects.map((_,i)=>card(i+1))
  const { faces } = prepareFaces(cards, cards.map((x,i)=>note(x,subjects[i])))
  const [anchor] = relatedFaces(faces)
  assert.deepEqual(new Set(anchor.related.map(r=>r.motif)),new Set(['boat','sea','lighthouse']))
})

test('even isolated groups have a crawl path from featured watches', () => {
  const subjects = ['cat','moon','leaves','type','flowers','bird']
  const cards = Array.from({length:130},(_,i)=>card(i+1))
  const { faces } = prepareFaces(cards,cards.map((x,i)=>note(x,subjects[i % subjects.length])))
  const linked = relatedFaces(faces,[1,2])
  const reached = new Set([1,2])
  for (const id of reached) {
    const face = linked.find(face=>face.id===id)
    assert.equal(new Set(face.related.map(r => r.id)).size,3)
    assert.equal(face.related[0].motif,face.motif)
    for (const peer of face.related) reached.add(peer.id)
  }
  assert.equal(reached.size,cards.length)
  assert.equal(new Set(linked.flatMap(face=>face.related.map(x=>x.id))).size,cards.length)
  assert.deepEqual(relatedFaces([...faces].reverse(),[2,1]), linked)
})

test('identical names get visible differentiators, including the shown fields when the artwork is similar', () => {
  const cards = [1,2,3].map(id=>card(id,{name:'Night Light'}))
  const notes = [note(cards[0],'moon'), note(cards[1],'moon').replace('|ds|','|hb|'), note(cards[2],'tree')]
  const { faces } = prepareFaces(cards, notes)
  assert.equal(new Set(faces.map(f=>f.qualifier)).size,3)
  assert.equal(faces[0].emphasizeFields,true)
  assert.equal(faces[1].emphasizeFields,true)
  assert.equal(faces[2].qualifier,'art.tree')
  const line = note(cards[0],'aircraft').split('|').slice(0,6).join('|')
  assert.equal(prepareFaces(cards.slice(0,1),[line+'|An aircraft leaves a long white trail.']).faces[0].detail,undefined)
})
