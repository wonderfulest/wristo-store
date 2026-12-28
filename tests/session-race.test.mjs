import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import vm from 'node:vm'

const source = readFileSync(new URL('../src/store/user.ts', import.meta.url), 'utf8')
const js = ts.transpile(source, { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 })
for (const action of ['logout', 'getUserInfo', 'updateUserInfo']) {
  test(action + ' cannot change a replacement session', async () => {
    const pending = Promise.withResolvers()
    const exports = {}
    let reads = 0
    const api = {
      logout: () => pending.promise,
      getUserInfo: () => { reads++; return pending.promise },
      updateUserInfo: () => pending.promise
    }
    vm.runInNewContext(js, { exports, localStorage: {}, require: id => id === 'pinia'
      ? { defineStore: (_, options) => ({ ...options.state(), ...options.actions }) } : api })
    const user = exports.useUserStore
    user.token = 'first'
    const result = user[action]({})
    user.token = 'second'
    const current = user.userInfo = { id: 2 }
    pending.resolve(action === 'getUserInfo' ? { id: 1 } : true)
    await result
    assert.equal(user.token, 'second')
    assert.equal(user.userInfo, current)
    assert.equal(reads, action === 'getUserInfo' ? 1 : 0)
  })
}

test('a profile read that started before an update cannot roll back the new profile', async () => {
  const pending = Promise.withResolvers()
  const exports = {}
  let reads = 0
  const current = { id: 10, nickname: 'New' }
  const api = {
    getUserInfo: () => ++reads === 1 ? pending.promise : Promise.resolve(current),
    updateUserInfo: async () => true
  }
  vm.runInNewContext(js, { exports, localStorage: {}, require: id => id === 'pinia'
    ? { defineStore: (_, options) => ({ ...options.state(), ...options.actions }) } : api })
  const user = exports.useUserStore
  user.token = 'unchanged'
  const slow = user.getUserInfo()
  assert.equal(await user.updateUserInfo({ nickname: 'New' }), true)
  pending.resolve({ id: 10, nickname: 'Old' })
  assert.equal(await slow, null)
  assert.equal(user.userInfo, current)
})

test('switching membership plans cannot open a second checkout', async () => {
  const page = readFileSync(new URL('../src/views/StudioMembership.vue', import.meta.url), 'utf8')
  const code = page.slice(page.indexOf('const handleCheckout ='), page.indexOf('onMounted(async'))
  const calls = []
  const context = {
    loadingPlanCode: { value: null }, selectedPlanCode: {}, disposed: false,
    hasActivePaidMembership: { value: false }, isPlanActionDisabled: () => false,
    userStore: { token: 'first', userInfo: { id: 2, email: 'test@example.test' } },
    getPaddleClientToken: () => 'fixture', requireCheckoutAdmission: async () => {},
    loadPaddle: async () => {}, initializePaddle() {},
    window: { Paddle: { Checkout: { open: data => calls.push(data) } } },
  }
  const checkout = vm.runInNewContext(ts.transpile(code, { target: ts.ScriptTarget.ES2022 }) + '\nhandleCheckout', context)
  await Promise.all(['monthly', 'annual'].map(code => checkout({ code, paddlePriceId: code })))
  assert.equal(calls.length, 1)
  assert.equal(calls[0].items[0].priceId, 'monthly')
})
