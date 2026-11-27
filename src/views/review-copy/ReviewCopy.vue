<template>
  <main class="review-copy">
    <section aria-labelledby="review-copy-title">
      <span class="eyebrow">WRISTO · 文案工具</span>
      <h1 id="review-copy-title">快速复制评价文案</h1>
      <p class="intro">打开随机一条，也可以换一句。请选择符合实际体验的文案。</p>
      <label for="review-text">当前文案 · 共 {{ reviewPhrases.length }} 条</label>
      <textarea id="review-text" ref="textarea" :value="phrase" readonly spellcheck="false" />
      <div class="actions">
        <button type="button" :disabled="copying" @click="copy">{{ copying ? '复制中…' : '复制文案' }}</button>
        <button type="button" class="secondary" :disabled="copying" @click="next">换一条并复制</button>
      </div>
      <p role="status" class="status">{{ status }}</p>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { reviewPhrases } from './phrases'

const index = ref(Math.floor(Math.random() * reviewPhrases.length))
const phrase = computed(() => reviewPhrases[index.value])
const textarea = ref<HTMLTextAreaElement>()
const copying = ref(false)
const status = ref('正在尝试自动复制…')
async function copy() {
  if (copying.value) return
  copying.value = true
  const text = phrase.value
  try {
    await navigator.clipboard.writeText(text)
    status.value = '已复制，可以直接粘贴。'
  } catch {
    status.value = '自动复制未获允许。请点击「复制文案」；若仍失败，可长按或选中文案手动复制。'
    textarea.value?.focus()
    textarea.value?.select()
  } finally {
    copying.value = false
  }
}
function next() {
  const candidates = reviewPhrases.map((text, i) => ({ text, i })).filter(item => item.text !== phrase.value)
  index.value = candidates[Math.floor(Math.random() * candidates.length)].i
  void copy()
}
onMounted(() => { void copy() })
</script>

<style scoped>
.review-copy { min-height: 70vh; padding: 64px 20px; background: #f7f8f5; }
.review-copy section { max-width: 680px; margin: auto; padding: 36px; border: 1px solid #dce3d4; border-radius: 24px; background: #fffdf8; color: #294c3b; }
.eyebrow { font-size: 12px; letter-spacing: 2px; color: #68785e; }
h1 { margin: 16px 0 12px; font-size: 28px; }
.intro { line-height: 1.7; color: #68785e; }
label { display: block; margin: 28px 0 10px; font-size: 13px; }
textarea { display: block; box-sizing: border-box; width: 100%; min-height: 190px; padding: 20px; resize: vertical; border: 1px solid #d3deca; border-radius: 14px; background: #edf0e5; color: #294c3b; font: inherit; font-size: 20px; line-height: 1.6; }
.actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 20px; }
button { padding: 13px 22px; border: 1px solid #294c3b; border-radius: 999px; background: #294c3b; color: white; font: inherit; cursor: pointer; }
button.secondary { background: transparent; color: #294c3b; }
button:disabled { opacity: .5; cursor: wait; }
button:focus-visible, textarea:focus-visible { outline: 3px solid #83976d; outline-offset: 3px; }
.status { min-height: 44px; margin-bottom: 0; font-size: 13px; line-height: 1.7; }
@media (max-width: 600px) { .review-copy { padding: 28px 16px; } .review-copy section { padding: 24px 20px; } h1 { font-size: 24px; } textarea { font-size: 18px; } }
</style>
