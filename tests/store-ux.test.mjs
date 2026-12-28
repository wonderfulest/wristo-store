import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { transform } from 'esbuild'
import { ref } from 'vue'

const watchCode = readFileSync(new URL('../src/utils/watchCode.ts', import.meta.url), 'utf8')
const compiled = await transform(watchCode, { loader: 'ts', format: 'esm' })
const { pasteWatchCode } = await import('data:text/javascript,' + encodeURIComponent(compiled.code))

test('paste preserves leading zeros, handles separators and rejects malformed codes', () => {
  for (const [text, expected] of [['012-345', '012345'], [' 012 345 ', '012345'], ['9876543', false], ['123a45', false]]) {
    let value, prevented = false
    pasteWatchCode({ clipboardData: { getData: () => text }, preventDefault() { prevented = true } },
      digits => { value = digits }, () => { value = false })
    assert.equal(value, expected)
    assert.equal(prevented, true)
  }
})

test('partial watch code pastes must fit without maxlength silently dropping digits', () => {
  for (const [value, start, end, text, reject] of [
    ['01234', 5, 5, '56', true],
    ['012345', 4, 6, '678', true],
    ['01234', 5, 5, '5', false],
    ['012345', 4, 6, '67', false],
    ['012345', 0, 6, '123', false],
  ]) {
    let prevented = false, invalid = false
    pasteWatchCode({
      currentTarget: { value, selectionStart: start, selectionEnd: end },
      clipboardData: { getData: () => text }, preventDefault() { prevented = true },
    }, () => assert.fail('partial input cannot replace all six digits'), () => { invalid = true })
    assert.equal(prevented, reject)
    assert.equal(invalid, reject)
  }
})

const source = readFileSync(new URL('../src/composables/watchLibrary.ts', import.meta.url), 'utf8')
  .replace(/^import .*$/gm, '').replace(/^export /gm, '')
const { code } = await transform(source + '\nreturn {library, rememberFace, removeFace}', { loader: 'ts' })
const load = storage => new Function('ref', 'getProductImageUrl', 'localStorage', code)(ref, p => p.rawImageUrl, storage)

test('library retains saved items, caps and deduplicates recent items, and tolerates storage failures', () => {
  const data = new Map()
  const storage = { getItem: k => data.get(k), setItem: (k, v) => data.set(k, v) }
  const { library, rememberFace, removeFace } = load(storage)
  const face = appId => ({ appId, name: 'Face ' + appId, rawImageUrl: 'preview', privateField: 'omit' })
  rememberFace('saved', face(1))
  for (let id = 1; id <= 26; id++) rememberFace('recent', face(id))
  rememberFace('recent', face(9))
  assert.equal(library.recent.value.length, 24)
  assert.equal(library.recent.value[0].appId, 9)
  assert.equal(new Set(library.recent.value.map(item => item.appId)).size, 24)
  assert.equal(load(storage).library.saved.value[0].appId, 1)
  assert.ok(!data.get('wristo.faces.saved').includes('privateField'))
  removeFace('saved', 1)
  assert.equal(load(storage).library.saved.value.length, 0)
  const offline = load({})
  offline.rememberFace('saved', face(1))
  assert.equal(offline.library.saved.value.length, 1)
})
