<script setup lang="ts">
import { useI18n } from '@/i18n'
import type { VisualMatch } from '@/api/visual'
import HeroThumbnail from '@/components/HeroThumbnail.vue'
import { getProductImageUrl } from '@/utils/productImage'
import { localizeProduct } from '@/utils/productLocalization'
import { addLocaleToPath } from '@/store/locale'
defineProps<{ matches: VisualMatch[] }>()
const emit = defineEmits<{ open: [] }>()
const { locale } = useI18n()
</script>

<template>
  <ul class="visual-matches">
    <li v-for="hit in matches" :key="hit.product.appId">
      <RouterLink :to="addLocaleToPath('/app/' + hit.product.appId, locale)" @click="emit('open')">
        <HeroThumbnail :src="getProductImageUrl(hit.product)" alt="" />
        <strong>{{ localizeProduct(hit.product, locale).name }}</strong>
        <span class="match-meta">
          <span v-if="hit.ambientMatch">{{ locale.startsWith('zh') ? '息屏匹配' : 'Always-on match' }} {{ Math.round(hit.similarity * 100) }}%</span>
          <span v-else>{{ locale.startsWith('zh') ? '相似度 ' : 'Similarity ' }}{{ Math.round(hit.similarity * 100) }}%</span>
          <span class="match-swatches" aria-hidden="true">
            <i v-for="(color, index) in hit.palette.slice(0, 3)" :key="index" :style="{ backgroundColor: color }" />
          </span>
        </span>
      </RouterLink>
    </li>
  </ul>
</template>

<style scoped>
.visual-matches { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); padding: 0; margin: 0; list-style: none; gap: 18px 12px; }
.visual-matches a { display: block; color: var(--color-ink); text-decoration: none; }
.visual-matches a:hover strong { color: var(--color-brand); text-decoration: underline; }
.visual-matches img { display: block; width: 100%; aspect-ratio: 1; object-fit: contain; border-radius: 50%; }
.visual-matches strong { display: block; margin: 9px 0 3px; font-size: .93rem; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.match-meta { display: flex; align-items: center; justify-content: space-between; gap: 3px; font-size: .75rem; color: #526561; flex-wrap: wrap; }
.match-swatches { display: flex; }
.match-swatches i { box-sizing: border-box; border-radius: 50%; width: 10px; height: 10px; border: 1px solid #0002; margin-left: 1px; }
@media(max-width: 940px) { .visual-matches { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media(max-width: 540px) { .visual-matches { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
</style>
