import assert from 'node:assert/strict'
import test from 'node:test'
import { getUnlockSearchQuery } from '../src/utils/unlockSearch.ts'

test('recognizes Garmin unlock and activation searches', () => {
  for (const term of ['code', ' CODE ', 'activate', 'activation', 'activate watch', 'activate watch face', 'Watch Code', 'watch-code', 'watchcode', 'Unlock Code', 'unlock', 'activation code', 'redeem code', '佳明解锁', '激活', '激活表盘', '兑换码']) {
    assert.deepEqual(getUnlockSearchQuery(term), {}, term)
  }
})

test('preserves six-digit codes including leading zeroes', () => {
  for (const term of ['012345', 'code 012345', 'Watch Code: 012345', 'activate 012345', 'redeem code 012345', '兑换码：012345', '解锁码０１２３４５']) {
    assert.deepEqual(getUnlockSearchQuery(term), { code: '012345' }, term)
  }
  assert.deepEqual(getUnlockSearchQuery('Unlock Code 1234567'), {})
})

test('keeps unrelated code and product searches in search results', () => {
  for (const term of ['QR code', 'promo code', 'discount code', 'source code', 'barcode', 'decode', 'activated', 'reactivate', 'unlockable', 'digital', 'watch', '12345', '1234567', 'code 1234567']) {
    assert.equal(getUnlockSearchQuery(term), null, term)
  }
})
