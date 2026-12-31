<template>
  <section>
    <TokenPreview v-if="!custom" :value="quick[selected].label + ' ' + quick[selected].preview">
      <header>
        <h2>{{ zh ? '快速复制' : 'Quick copy' }}</h2>
        <small>{{ zh ? '点按复制代码，数值为显示示例' : 'Tap to copy the code. Values are examples.' }}</small>
      </header>
      <div class="quick">
        <button v-for="(item, index) in quick" :key="item.code" type="button"
          @focus="selected = index" @mouseenter="selected = index" @click="selected = index; $emit('copy', item.code)">
          <span>{{ item.label }} {{ item.preview }}</span>
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
            <rect x="8" y="8" width="13" height="13" rx="2" />
            <path d="M15 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h1" />
          </svg>
        </button>
      </div>
    </TokenPreview>
    <header class="tools">
      <h2>{{ zh ? '常用组合' : 'Common combinations' }} · {{ total }}</h2>
      <input v-model.trim="query" type="search" :aria-label="zh ? '搜索' : 'Search'" :placeholder="zh ? '搜索心率、节气或 ds9' : 'Search heart rate, solar terms or ds9'" />
      <button type="button" @click="zh = !zh">{{ zh ? 'English' : '中文' }}</button>
    </header>
    <div class="filters">
      <button type="button" :aria-pressed="category === -1" @click="category = -1">{{ zh ? '全部' : 'All' }} {{ total }}</button>
      <button v-for="(group, index) in groups" :key="index" type="button" :aria-pressed="category === index" @click="category = index">
        {{ group.title }} {{ group.items.length }}
      </button>
    </div>
    <p v-if="!visible.length">{{ zh ? '没有匹配的组合，请更换关键词或分类。' : 'No matches. Try another keyword or category.' }}</p>
    <div class="cards">
      <template v-for="group in visible" :key="group.title">
        <article v-for="item in group.items" :key="item.code">
          <small>{{ group.title }}</small>
          <strong>{{ item.preview }}</strong>
          <div class="actions">
            <code>{{ item.code }}</code>
            <button type="button" @click="$emit('edit', item.code)">{{ custom ? (zh ? '载入编辑' : 'Load') : (zh ? '自定义' : 'Customize') }}</button>
            <button type="button" :aria-label="copyLabel + ' ' + item.preview" @click="$emit('copy', item.code)">{{ copyLabel }}</button>
          </div>
        </article>
      </template>
    </div>
    <p>{{ zh ? '示例使用模拟数据。天气、健康数据和中文显示取决于设备及字体支持。' : 'Sample values only. Weather, health data and Chinese text depend on device and font support.' }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from '../../i18n'
import { resolveTokenTemplate } from '../../engine/expression/textTemplateTokens'
import { DEFAULT_EXPRESSION_TOKEN_CATALOG as catalog } from '../../engine/expression/tokenCatalog'
import { tokenExamples } from './tokenExamples'

import TokenPreview from './TokenPreview.vue'

defineProps<{ custom: boolean }>()
defineEmits<{ copy: [code: string]; edit: [code: string] }>()
const { locale } = useI18n()
const zh = ref(locale.value.startsWith('zh'))
const copyLabel = computed(() => zh.value ? '复制' : 'Copy')
const category = ref(-1)
const query = ref('')
watch(locale, value => { zh.value = value.startsWith('zh') })
watch(zh, () => { query.value = '' })
// Use a solar term date so today's festival/term token also has a visible example.
const sample = new Date(2026, 11, 7, 15, 30)
const selected = ref(0)
const quick = computed(() => [
  [zh.value ? '心率' : 'HR', '(ds9) + " bpm"'],
  [zh.value ? '步数' : 'Steps', zh.value ? '(ai12) + " 步"' : '(ai12)'],
  [zh.value ? '电量' : 'Battery', '(ds3) + "%"'],
  [zh.value ? '气温' : 'Temp', '(w10) + "°"'],
  [zh.value ? '热量' : 'Cal', '(ai4) + " kcal"'],
  [zh.value ? '身体电量' : 'Body Battery', '(ds330)'],
].map(([label, code]) => ({ label, code, preview: resolveTokenTemplate(code, sample) })))
const groups = computed(() => tokenExamples(zh.value).map(({ title, items }) => ({
  title,
  items: items.map(code => {
    const preview = resolveTokenTemplate(code, sample)
    const labels = Array.from(code.matchAll(/\(([\w.]+)\)/g), match => {
      const token = catalog.getByCode(match[1])
      return [token?.label, token?.labelCn].join(' ')
    })
    return { code, preview, search: [title, preview, code, ...labels].join(' ').toLowerCase() }
  }),
})))
const total = computed(() => groups.value.reduce((sum, group) => sum + group.items.length, 0))
const visible = computed(() => groups.value
  .filter((_, index) => category.value === -1 || index === category.value)
  .map(group => ({ ...group, items: group.items.filter(item => item.search.includes(query.value.toLowerCase())) }))
  .filter(group => group.items.length))
</script>

<style scoped>
header, .filters, .actions, button { display: flex; gap: 8px; align-items: center; }
header, .filters { flex-wrap: wrap; }
header { justify-content: space-between; }
h2 { margin: 0; font-size: 21px; color: #76f1c6; }
header small { color: #c3ddd6; }
.tools { margin: 26px 0 16px; }
.tools h2 { color: var(--studio-text); margin-right: auto; }
small, p { color: var(--studio-text-muted); font-size: 13px; }
input, button { font: inherit; min-height: 42px; border-radius: 9px; padding: 8px 12px; }
input { min-width: 0; width: 300px; font-size: 16px; border: 1px solid #dce6e4; background: white; color: inherit; }
button { cursor: pointer; justify-content: center; font-size: 14px; color: #007557; background: #e3f7ef; border: 0; }
button:hover { box-shadow: 0 0 0 2px #34bf9c; }
.quick, .cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin: 18px 0; }
.quick { margin-bottom: 0; gap: 10px; }
.quick button { background: #ffffff0c; color: white; border: 1px solid #ffffff26; justify-content: space-between; min-height: 52px; }
.quick svg { flex-shrink: 0; opacity: .75; }
.filters button { background: white; color: #304b44; border: 1px solid #dce6e4; font-size: 13px; min-height: 36px; }
.filters [aria-pressed=true] { color: white; background: #116950; }
article { display: flex; flex-direction: column; padding: 18px; background: white; border: 1px solid #dce6e4; border-radius: 14px; }
strong { font-size: 20px; overflow-wrap: anywhere; margin: 8px 0 16px; }
.actions { margin-top: auto; border-top: 1px solid #edf1f0; padding-top: 12px; }
.actions button { padding: 8px 10px; flex-shrink: 0; }
code { flex: 1; min-width: 0; font: 13px/1.6 var(--studio-font-mono); color: #516562; overflow-wrap: anywhere; }
@media (max-width: 1000px) { .cards { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 720px) {
  .quick { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; }
  .quick button { padding: 6px; font-size: 13px; gap: 3px; }
  .cards { grid-template-columns: minmax(0, 1fr); }
  .tools h2 { width: 100%; }
  input { flex: 1; }
  article { padding: 14px; }
  .filters { gap: 6px; }
  .filters button { padding: 7px 9px; min-height: 40px; }
  .actions { display: grid; grid-template-columns: 1fr 1fr; }
  code { grid-column: 1 / -1; }
  .actions button { min-height: 44px; }
}
</style>
