<template>
  <main class="review-copy">
    <section aria-labelledby="review-copy-title">
      <span class="eyebrow">WRISTO · 文案工具</span>
      <h1 id="review-copy-title">快速复制评价文案</h1>
      <p class="intro">先选择好评或差评，随机抽取一条文案；切换并复制会随机换一条。请选择符合实际体验的文案。</p>
      <div class="categories" role="group" aria-label="评价类型">
        <button type="button" :class="{ secondary: category !== 'positive' }" :aria-pressed="category === 'positive'" :disabled="copying" @click="selectCategory('positive')">好评</button>
        <button type="button" :class="{ secondary: category !== 'negative' }" :aria-pressed="category === 'negative'" :disabled="copying" @click="selectCategory('negative')">差评</button>
      </div>
      <label for="review-text">当前{{ category === 'positive' ? '好评' : '差评' }} · 好评 {{ reviewPhrases.length }} 条 / 差评 {{ negativeReviewPhrases.length }} 条</label>
      <textarea id="review-text" ref="textarea" :value="phrase" readonly spellcheck="false" />
      <div class="actions">
        <button type="button" :disabled="copying" @click="copy">复制</button>
        <button type="button" class="secondary" :disabled="copying" @click="nextAndCopy">切换并复制</button>
      </div>
      <p class="translation" aria-live="polite">{{ reviewTranslations[phrase] }}</p>
      <p v-if="status" role="status" class="status">{{ status }}</p>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { reviewPhrases, negativeReviewPhrases, reviewTranslations } from './phrases'

type ReviewCategory = 'positive' | 'negative'
const category = ref<ReviewCategory>('negative')
const activePhrases = computed(() => category.value === 'positive' ? reviewPhrases : negativeReviewPhrases)
const phrase = ref(activePhrases.value[Math.floor(Math.random() * activePhrases.value.length)])
const textarea = ref<HTMLTextAreaElement>()
const copying = ref(false)
const status = ref('')

function pickPhrase(target: ReviewCategory) {
  category.value = target
  const pool = activePhrases.value
  const alternatives = pool.filter(text => text !== phrase.value)
  const candidates = alternatives.length ? alternatives : pool
  phrase.value = candidates[Math.floor(Math.random() * candidates.length)]
}

function selectCategory(target: ReviewCategory) {
  if (copying.value || category.value === target) return
  pickPhrase(target)
  status.value = ''
}

function nextAndCopy() {
  if (copying.value) return
  pickPhrase(category.value)
  void copy()
}

async function copy() {
  if (copying.value) return
  copying.value = true
  const label = category.value === 'positive' ? '好评' : '差评'
  try {
    await navigator.clipboard.writeText(phrase.value)
    status.value = `${label}已复制，可以直接粘贴。`
  } catch {
    status.value = '复制未获允许。请长按或选中当前文案手动复制。'
    textarea.value?.focus()
    textarea.value?.select()
  } finally {
    copying.value = false
  }
}
</script>

<style scoped>
.review-copy { min-height: 70vh; padding: 64px 20px; background: #f7f8f5; }
.review-copy section { max-width: 680px; margin: auto; padding: 36px; border: 1px solid #dce3d4; border-radius: 24px; background: #fffdf8; color: #294c3b; }
.eyebrow { font-size: 12px; letter-spacing: 2px; color: #68785e; }
h1 { margin: 16px 0 12px; font-size: 28px; }
.intro { line-height: 1.7; color: #68785e; }
label { display: block; margin: 28px 0 10px; font-size: 13px; }
textarea { display: block; box-sizing: border-box; width: 100%; min-height: 190px; padding: 20px; resize: vertical; border: 1px solid #d3deca; border-radius: 14px; background: #edf0e5; color: #294c3b; font: inherit; font-size: 20px; line-height: 1.6; }
.categories { display: flex; gap: 12px; margin-top: 24px; }
.actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 20px; }
button { padding: 13px 22px; border: 1px solid #294c3b; border-radius: 999px; background: #294c3b; color: white; font: inherit; cursor: pointer; }
button.secondary { background: transparent; color: #294c3b; }
button:disabled { opacity: .5; cursor: wait; }
button:focus-visible, textarea:focus-visible { outline: 3px solid #83976d; outline-offset: 3px; }
.translation, .status { min-height: 44px; margin-bottom: 0; font-size: 13px; line-height: 1.7; }
@media (max-width: 600px) { .review-copy { padding: 28px 16px; } .review-copy section { padding: 24px 20px; } h1 { font-size: 24px; } textarea { font-size: 18px; } }
</style>
