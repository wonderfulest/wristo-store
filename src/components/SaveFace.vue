<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '@/i18n'
import { library, rememberFace, removeFace } from '@/composables/watchLibrary'

const props = defineProps<{ product: Parameters<typeof rememberFace>[1] }>()
const { t } = useI18n()
const saved = computed(() => library.saved.value.some(face => face.appId === props.product.appId))
function toggle() {
  if (saved.value) removeFace('saved', props.product.appId)
  else rememberFace('saved', props.product)
}
</script>

<template>
  <button class="save-face" type="button" :aria-label="t('library.saved') + ' · ' + product.name"
    :aria-pressed="saved" @click.stop="toggle">
    <svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" :fill="saved ? 'currentColor' : 'none'" aria-hidden="true">
      <path d="M12 21 3.7 12.5C-2 6.2 6.5-1 12 5.7 17.5-1 26 6.2 20.3 12.5Z"/>
    </svg>
  </button>
</template>

<style scoped>
.save-face { flex:none; display:grid; place-items:center; width:44px; height:44px; padding:0; background:transparent; color:#385b4d; border:0; border-radius:50%; cursor:pointer; }
.save-face:hover { background:#edf3ef; }
.save-face[aria-pressed=true] { color:#bd3653; }
</style>
