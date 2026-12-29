import { test } from 'node:test'
import assert from 'node:assert/strict'
import { androidLinks } from '../scripts/android-app-links.ts'

test('association is disabled without Play signing evidence', () => {
  assert.equal(androidLinks(''), undefined)
  for (const invalid of ['debug', 'AA:BB', 'A'.repeat(40), 'GG:'.repeat(31) + 'GG']) {
    assert.throws(() => androidLinks(invalid))
  }
})
test('only the Wristo Play package is associated with deduplicated public certificate digests', () => {
  const first = Array(32).fill('a0').join(':')
  const next = Array(32).fill('e9').join(':')
  const result = androidLinks([first, first.toUpperCase(), next].join(','))
  assert.deepEqual(result, [{
    relation: ['delegate_permission/common.handle_all_urls'],
    target: { namespace: 'android_app', package_name: 'com.wristo.app',
      sha256_cert_fingerprints: [first.toUpperCase(), next.toUpperCase()] },
  }])
})
