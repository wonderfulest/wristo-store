import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
const source = readFileSync(new URL('../src/components/AdminCategoryEditorDialog.vue', import.meta.url), 'utf8')
const script = source.match(/<script setup lang="ts">([\s\S]*?)<\/script>/)[1].replace(/^import .*$/gm, '')
function setup() {
  const calls = [], props = { modelValue: true, appId: 12, selectedCategories: [{ id: 9, name: 'Archived', slug: 'archived', isActive: 0 }] }
  const context = { defineProps: () => props, defineEmits: () => () => {}, ref: value => ({ value }), computed: getter => typeof getter === 'function' ? { get value() { return getter() } } : { get value() { return getter.get() }, set value(v) { getter.set(v) } }, watch: () => {}, ElMessage: { success() {}, error() {} }, getAdminCategories: async () => [{ id: 1, name: 'Active', slug: 'active' }, { id: 9, name: 'Hidden', slug: 'hidden', isActive: 0 }], updateProductCategories: async (...args) => calls.push(args) }
  vm.createContext(context)
  vm.runInContext(ts.transpileModule(script, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText + '\nthis.state = { handleOpen, saveCategories, selectedIds, categories, toggleCategory };', context)
  return { ...context.state, calls }
}
test('website-hidden categories can be retained, removed, and added again', async () => {
  const s = setup(); await s.handleOpen(); await s.saveCategories()
  assert.deepEqual(JSON.parse(JSON.stringify(s.calls[0])), [12, [9]])
  assert.equal(s.categories.value.find(c => c.id === 9).isActive, 0)
  s.toggleCategory(9); await s.saveCategories()
  assert.deepEqual(JSON.parse(JSON.stringify(s.calls[1])), [12, []])
  s.toggleCategory(9); await s.saveCategories()
  assert.deepEqual(JSON.parse(JSON.stringify(s.calls[2])), [12, [9]])
  assert.doesNotMatch(source, /disabled="[^"]*isActive/)
  assert.match(source, /getAdminCategories/)
})
