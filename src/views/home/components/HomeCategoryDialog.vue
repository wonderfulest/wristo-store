<template>
  <el-dialog
    v-model="visible"
    class="home-category-dialog"
    :title="t('home.categoryPromptTitle')"
    width="min(760px, calc(100vw - 32px))"
    align-center
    append-to-body
    @open="loadCategories"
  >
    <p class="category-prompt-description">{{ t('home.categoryPromptDescription') }}</p>
    <p v-if="loading" role="status">{{ t('home.loadingMore') }}</p>
    <div v-else-if="failed || !categories.length" role="status">
      <p>{{ t('home.sectionUnavailable') }}</p>
      <el-button @click="loadCategories">{{ t('home.loadMoreRetry') }}</el-button>
    </div>
    <div v-else class="category-prompt-grid">
      <RouterLink
        v-for="category in categories"
        :key="category.id"
        :to="addLocaleToPath(`/categories/${encodeURIComponent(category.slug)}`, localeStore.currentLocale)"
        class="category-prompt-card"
        @click="visible = false"
      >
        <img v-if="categoryCover(category)" :src="categoryCover(category)!" alt="" loading="lazy" />
        <span v-else class="category-prompt-placeholder" aria-hidden="true">{{ category.name.charAt(0) }}</span>
        <strong>{{ category.name }}</strong>
      </RouterLink>
    </div>
    <template #footer>
      <el-button @click="visible = false">{{ t('home.categoryPromptContinue') }}</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { getSeries } from '@/api/product'
import type { Series } from '@/types'
import { useI18n } from '@/i18n'
import { addLocaleToPath, useLocaleStore } from '@/store/locale'
import { categoryCover } from '@/utils/categoryCover'

const visible = defineModel<boolean>({ default: false })
const { t } = useI18n()
const localeStore = useLocaleStore()
const categories = ref<Series[]>([])
const loading = ref(false)
const failed = ref(false)

async function loadCategories() {
  if (loading.value || categories.value.length) return
  loading.value = true
  failed.value = false
  try {
    categories.value = (await getSeries()).filter(category => category.slug && category.slug !== 'whole' && category.isActive !== 0)
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.category-prompt-description { margin: 0 0 20px; color: var(--color-muted); line-height: 1.6; }
.category-prompt-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.category-prompt-card { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 16px 12px; border: 1px solid var(--color-line); border-radius: 12px; background: var(--color-surface); color: var(--color-ink); text-decoration: none; text-align: center; }
.category-prompt-card:hover { border-color: #294c3b; background: #eef2e9; }
.category-prompt-card:focus-visible { outline: 2px solid #294c3b; outline-offset: 2px; }
.category-prompt-card img { width: 100px; max-width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 50%; }
.category-prompt-placeholder { display: grid; place-items: center; width: 100px; max-width: 100%; aspect-ratio: 1; background: #e4e9df; border-radius: 50%; font-size: 36px; }
@media (max-width: 600px) { .category-prompt-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
</style>

<style>
.el-dialog.home-category-dialog { padding: 24px; border-radius: 20px; background: #f7f8f5; }
.home-category-dialog .el-dialog__body { max-height: 60dvh; overflow-y: auto; }
@media (max-width: 600px) { .el-dialog.home-category-dialog { padding: 16px; } }
</style>
