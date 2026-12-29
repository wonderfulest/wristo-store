import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const source = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

test('Android and iOS have distinct in-app paths and an independent web deletion option', () => {
  const page = source('public/account-deletion.html')
  for (const text of ['Delete in the Android app', 'Account → Settings → Delete account',
    'DELETE', 'Verify with Apple', 'Send Deletion Code', 'Delete Account Permanently',
    'https://play.google.com/store/account/subscriptions', 'https://apps.apple.com/account/subscriptions',
    'Delete in the iOS app', 'mailto:support@wristo.io', 'cannot be undone',
    'Historical transaction references']) {
    assert.ok(page.includes(text), text)
  }
})

test('the mobile privacy page renders the optional Android disclosures in English and Chinese', () => {
  const view = source('src/views/PrivacyPolicy.vue')
  const translations = source('src/i18n.ts').split('\n')
  for (const [key,required] of [
    ['androidSyncBody',['Google Code Scanner']],
    ['androidBillingBody',['Google Play']],
    ['androidPushBody',['Firebase Cloud Messaging']],
    ['healthBody',['Android', 'Garmin Connect']],
    ['deletionBody',['Android','Google Play', 'DELETE']],
  ]) {
    assert.ok(view.includes("t('privacy." + key + "')"), key)
    const lines = translations.filter(line => line.includes("'privacy." + key + "':"))
    assert.ok(lines.length >= 2, key)
    assert.ok(lines.some(line => /[\u3400-\u9fff]/.test(line)), key)
    for (const term of required) {
      for (const line of lines) assert.ok(line.includes(term), key + ' ' + term)
    }
  }
  assert.ok(view.includes('/account-deletion.html'))
})
