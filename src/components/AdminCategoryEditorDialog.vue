<template>
  <el-dialog
    v-model="visible"
    title="编辑应用分类"
    width="760px"
    append-to-body
    align-center
    :z-index="11000"
    :close-on-click-modal="false"
    :close-on-press-escape="!saving"
    :show-close="!saving"
    class="admin-category-dialog"
    @open="handleOpen"
  >
    <div class="category-editor">
      <div class="category-editor-product">
        <img v-if="imageUrl && !imageFailed" :src="imageUrl" :alt="appName || '表盘预览'" @error="imageFailed = true" />
        <div v-else class="category-editor-image-empty">暂无图片</div>
        <div><strong>{{ appName || '当前应用' }}</strong><p>ID {{ appId }}</p></div>
      </div>
      <section class="category-editor-selected" aria-label="已选分类">
        <div class="category-editor-heading">
          <strong aria-live="polite">已选分类 · {{ selectedIds.length }}</strong>
          <button type="button" class="category-editor-link" :disabled="saving || loading || !selectedIds.length" @click="selectedIds = []">清空已选</button>
        </div>
        <div class="category-editor-tags">
          <button v-for="category in selectedCategoriesList" :key="category.id" type="button" class="category-editor-tag" :disabled="saving || loading" :aria-label="`移除 ${category.name}`" @click="toggleCategory(category.id)">
            {{ category.name }} <span aria-hidden="true">×</span>
          </button>
          <span v-if="!selectedIds.length" class="category-editor-hint">尚未选择分类，请在下方选择</span>
        </div>
      </section>
      <div class="category-editor-heading"><strong>全部分类</strong><span class="category-editor-hint">可多选，点击选择或取消</span></div>
      <input v-model="search" class="category-editor-search" type="search" aria-label="搜索分类" placeholder="搜索分类…" :disabled="loading || saving" />
      <div class="category-editor-options" :aria-busy="loading">
        <p v-if="loading" role="status">正在加载分类…</p>
        <div v-else-if="!categoriesLoaded" role="alert">分类加载失败。<button type="button" class="category-editor-link" @click="handleOpen">重新加载</button></div>
        <div v-else class="category-editor-grid">
          <label v-for="category in filteredCategories" :key="category.id" class="category-editor-option" :class="{ selected: selectedIds.includes(category.id) }">
            <input v-model="selectedIds" type="checkbox" :value="category.id" :disabled="saving || (!selectedIds.includes(category.id) && selectedIds.length >= 3)" />
            <span>{{ category.name }}{{ category.isActive === 0 ? "（网站隐藏）" : "" }}</span>
          </label>
          <p v-if="!filteredCategories.length" class="category-editor-hint">{{ search ? '没有匹配的分类' : '暂无可选分类' }}</p>
        </div>
      </div>
    </div>
    <template #footer>
      <div class="category-editor-footer">
        <div class="category-editor-summary"><strong>已选择 {{ selectedIds.length }} 个分类</strong><span class="category-editor-hint">最多选择 3 个分类，独立保存，不影响标签</span></div>
        <div class="category-editor-actions">
          <button type="button" class="category-editor-btn" :disabled="saving" @click="visible = false">取消</button>
          <button type="button" class="category-editor-btn primary" :disabled="saving || loading || !categoriesLoaded || !appId || selectedIds.length > 3" @click="saveCategories">{{ saving ? '保存中…' : '保存分类' }}</button>
        </div>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { getAdminCategories, updateProductCategories } from '@/api/product'
import type { CategoryVO, Series } from '@/types'

const props = defineProps<{
  modelValue: boolean
  appId?: number | null
  appName?: string
  imageUrl?: string
  selectedCategories?: CategoryVO[] | null
}>()
const emit = defineEmits<{
  (event: 'update:modelValue', value: boolean): void
  (event: 'saved', categories: CategoryVO[]): void
}>()
const categories = ref<Series[]>([])
const selectedIds = ref<number[]>([])
const search = ref('')
const imageFailed = ref(false)
const loading = ref(false)
const categoriesLoaded = ref(false)
const saving = ref(false)
const visible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value),
})
const selectedCategoriesList = computed(() => categories.value.filter(category => selectedIds.value.includes(category.id)))
const filteredCategories = computed(() => {
  const query = search.value.trim().toLocaleLowerCase()
  return categories.value.filter(category => category.name.toLocaleLowerCase().includes(query))
})
const toggleCategory = (id: number) => {
  selectedIds.value = selectedIds.value.includes(id) ? selectedIds.value.filter(value => value !== id) : [...selectedIds.value, id]
}
const syncSelectedIds = () => {
  const assignableIds = new Set(categories.value.map(category => category.id))
  selectedIds.value = [...new Set((props.selectedCategories || []).map(category => Number(category.id)).filter(id => assignableIds.has(id)))]
}
const handleOpen = async () => {
  search.value = ''
  imageFailed.value = false
  categoriesLoaded.value = false
  selectedIds.value = []
  categories.value = []
  loading.value = true
  try {
    categories.value = (await getAdminCategories())
      .filter(category => category.slug !== 'whole')
      .map(category => ({ ...category, id: Number(category.id) }))
      .sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }))
    categoriesLoaded.value = true
    syncSelectedIds()
  } catch {
    categories.value = []
  } finally {
    loading.value = false
  }
}
const saveCategories = async () => {
  if (!props.appId || !categoriesLoaded.value || saving.value || loading.value) return
  if (selectedIds.value.length > 3) {
    ElMessage.error('最多选择 3 个分类')
    return
  }
  saving.value = true
  try {
    await updateProductCategories(Number(props.appId), [...selectedIds.value])
    visible.value = false
    emit('saved', selectedCategoriesList.value.map(category => ({ id: category.id, name: category.name, slug: category.slug })))
    ElMessage.success('分类已更新')
  } catch {
    ElMessage.error({ message: '分类保存失败，请重试', zIndex: 12000 })
  } finally {
    saving.value = false
  }
}
watch(() => props.imageUrl, () => { imageFailed.value = false })
</script>

<style scoped>
.category-editor { display: flex; flex-direction: column; gap: 16px; min-height: 0; height: 100%; color: #253d3b; }
.category-editor-product { display: flex; align-items: center; gap: 20px; }
.category-editor-product img, .category-editor-image-empty { width: 112px; height: 112px; flex-shrink: 0; object-fit: contain; border-radius: 12px; background: #f5f8f7; }
.category-editor-image-empty { display: grid; place-items: center; color: #64748b; font-size: 13px; }
.category-editor-product strong { font-size: 18px; overflow-wrap: anywhere; }
.category-editor-product p { margin: 8px 0 0; color: #64748b; }
.category-editor-selected { padding: 16px; border-radius: 12px; background: #edf7f5; }
.category-editor-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.category-editor-tags { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; max-height: 88px; overflow-y: auto; }
.category-editor-tag { display: inline-flex; align-items: center; gap: 12px; border: 0; border-radius: 8px; background: #d2ece7; color: #16615b; padding: 7px 12px; cursor: pointer; }
.category-editor-tag span { font-size: 18px; }
.category-editor-link { border: 0; padding: 0; background: none; color: #087f79; cursor: pointer; }
.category-editor-search { box-sizing: border-box; width: 100%; padding: 11px 14px; border: 1px solid #d7e1de; border-radius: 8px; font: inherit; }
.category-editor-options { min-height: 70px; overflow-y: auto; flex: 1; padding: 2px; }
.category-editor-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.category-editor-option { display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 8px 12px; box-sizing: border-box; border: 1px solid #d7e1de; border-radius: 9px; cursor: pointer; overflow-wrap: anywhere; }
.category-editor-option:hover { border-color: #087f79; }
.category-editor-option.selected { border-color: #087f79; background: #edf7f5; color: #086a65; }
.category-editor-option input { width: 18px; height: 18px; margin: 0; flex-shrink: 0; accent-color: #087f79; }
.category-editor-hint { font-size: 12px; color: #64748b; }
.category-editor-footer, .category-editor-actions { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.category-editor-summary { display: grid; gap: 6px; text-align: left; }
.category-editor-btn { min-height: 42px; padding: 0 20px; border: 1px solid #cbd5d1; border-radius: 9px; background: #fff; color: #334155; cursor: pointer; white-space: nowrap; }
.category-editor-btn.primary { border-color: #087f79; background: #087f79; color: #fff; }
button:disabled { cursor: not-allowed; opacity: .5; }
button:focus-visible, input:focus-visible { outline: 2px solid #087f79; outline-offset: 3px; }
:global(.admin-category-dialog.el-dialog) { display: flex; flex-direction: column; max-width: calc(100vw - 32px); max-height: calc(100dvh - 32px); padding: 24px; border-radius: 18px; }
:global(.admin-category-dialog .el-dialog__header) { flex-shrink: 0; padding-bottom: 20px; }
:global(.admin-category-dialog .el-dialog__title) { font-size: 23px; font-weight: 700; }
:global(.admin-category-dialog .el-dialog__body) { display: flex; flex-direction: column; min-height: 0; overflow: hidden; }
:global(.admin-category-dialog .el-dialog__footer) { flex-shrink: 0; border-top: 1px solid #e5ebe8; margin-top: 20px; padding-top: 20px; }
@media (max-width: 600px) {
  .category-editor-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .category-editor-product img, .category-editor-image-empty { width: 80px; height: 80px; }
  .category-editor-heading { flex-wrap: wrap; }
  .category-editor-summary .category-editor-hint { display: none; }
  .category-editor-btn { padding: 0 12px; }
  :global(.admin-category-dialog.el-dialog) { padding: 16px; }
}
@media (max-height: 600px) {
  .category-editor { gap: 10px; }
  .category-editor-product img, .category-editor-image-empty { width: 56px; height: 56px; }
  .category-editor-selected { padding: 10px; }
  .category-editor-tags { max-height: 42px; }
}
</style>
