<template>
  <section id="tokens-examples-panel" role="tabpanel" aria-labelledby="tokens-examples-tab">
    <header>
      <h2>{{ zh ? '常用组合' : 'Common combinations' }}</h2>
      <button type="button" class="language" @click="zh = !zh">{{ zh ? 'English' : '中文' }}</button>
    </header>
    <p>{{ zh ? '先看显示效果，再复制代码。每个数据栏粘贴一条，保存后同步手表。' : 'Choose a preview and copy its code. Paste one expression per data field, save and sync your watch.' }}</p>
    <p>{{ zh ? '示例使用模拟数据。天气、健康数据和中文显示取决于设备及字体支持。' : 'Previews use sample data. Chinese calendar values stay in Chinese. Fonts, weather and health data depend on your device.' }}</p>
    <div class="filters">
      <select v-model="category" :aria-label="zh ? '分类' : 'Category'">
        <option :value="-1">{{ zh ? '全部分类' : 'All categories' }}</option>
        <option v-for="(group, index) in groups" :key="index" :value="index">{{ group.title }}</option>
      </select>
      <input v-model.trim="query" type="search" :aria-label="zh ? '搜索' : 'Search'" :placeholder="zh ? '搜索心率、节气或 ds9' : 'Search heart rate, solar terms or ds9'" />
    </div>
    <p v-if="!visible.length">{{ zh ? '没有匹配的组合，请更换关键词或分类。' : 'No matches. Try another keyword or category.' }}</p>
    <section v-for="group in visible" :key="group.title">
      <h3>{{ group.title }} <small>{{ group.items.length }}</small></h3>
      <div class="cards">
        <article v-for="item in group.items" :key="item.code">
          <strong>{{ item.preview }}</strong>
          <button type="button" :aria-label="copyLabel + ' ' + item.preview" @click="$emit('copy', item.code)">{{ copyLabel }}</button>
          <code>{{ item.code }}</code>
        </article>
      </div>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from '../../i18n'
import { resolveTokenTemplate } from '../../engine/expression/textTemplateTokens'
import { DEFAULT_EXPRESSION_TOKEN_CATALOG as catalog } from '../../engine/expression/tokenCatalog'
import { tokenExamples } from './tokenExamples'

defineEmits<{ copy: [code: string] }>()
const { locale } = useI18n()
const zh = ref(locale.value.startsWith('zh'))
const copyLabel = computed(() => zh.value ? '复制' : 'Copy')
const category = ref(-1)
const query = ref('')
watch(locale, value => { zh.value = value.startsWith('zh') })
watch(zh, () => { query.value = '' })
// Use a solar term date so today's festival/term token also has a visible example.
const sample = new Date(2026, 11, 7, 15, 30)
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
const visible = computed(() => groups.value
  .filter((_, index) => category.value === -1 || index === category.value)
  .map(group => ({ ...group, items: group.items.filter(item => item.search.includes(query.value.toLowerCase())) }))
  .filter(group => group.items.length))
</script>

<style scoped>
header, .filters { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; margin-top: 20px; }
header { justify-content: space-between; }
h2, h3, p { margin: 0; }
h2 { font-size: 22px; }
h3 { font-size: 17px; margin: 26px 0 10px; }
small, p { color: var(--studio-text-muted); font-weight: 400; }
p { margin-top: 6px; font-size: 14px; line-height: 1.6; }
input, select, button { font: inherit; min-height: 42px; border-radius: 8px; padding: 8px 12px; }
input, select { min-width: 0; max-width: 100%; border: 1px solid var(--studio-border-strong); background: white; color: inherit; }
input { flex: 1 1 260px; }
button { cursor: pointer; font-size: 14px; color: var(--studio-primary); background: var(--studio-primary-soft); border: 0; }
button:hover { background: var(--studio-primary-soft-hover); }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 350px), 1fr)); gap: 12px; }
article { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 14px; background: white; border: 1px solid var(--studio-border); border-radius: 12px; }
strong { font-size: 18px; overflow-wrap: anywhere; }
code { grid-column: 1 / -1; align-self: stretch; font: 13px/1.6 var(--studio-font-mono); background: var(--studio-surface-soft); padding: 10px; border-radius: 6px; overflow-wrap: anywhere; }
@media (max-width: 600px) { select { width: 100%; } }
</style>
