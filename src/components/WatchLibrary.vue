<script setup lang="ts">
import HeroThumbnail from '@/components/HeroThumbnail.vue'
import WristoDialog from "@/components/overlay/WristoDialog.vue"
import { ref } from 'vue'
import { useI18n } from '@/i18n'
import { addLocaleToPath, useLocaleStore } from '@/store/locale'
import { useProductLocalization } from '@/composables/useProductLocalization'
import { library, removeFace } from '@/composables/watchLibrary'

const { t } = useI18n()
const locale = useLocaleStore()
const localized = useProductLocalization()
const active = ref<'saved' | 'recent'>('saved')
const open = ref(false)
const shelves = ['saved', 'recent'] as const
</script>

<template>
  <div class="shelves">
    <button v-for="shelf in shelves" :key="shelf" type="button" @click="active = shelf; open = true">
      {{ t('library.' + shelf) }}<span v-if="library[shelf].value.length"> ({{ library[shelf].value.length }})</span>
    </button>
    <WristoDialog sheet v-model="open" width="min(480px, 94vw)" :title="t('library.' + active)">
      <p>{{ t('library.local') }}</p>
      <p v-if="!library[active].value.length">{{ t(active === 'saved' ? 'library.saveHint' : 'library.recentHint') }}</p>
      <div class="entries">
        <div v-for="face in library[active].value" :key="face.appId" class="entry">
          <RouterLink :to="addLocaleToPath('/app/' + face.appId, locale.currentLocale)" @click="open = false">
            <HeroThumbnail v-if="face.imageUrl" :src="face.imageUrl" width="56" height="56" alt="" />
            {{ localized(face).name }}
          </RouterLink>
          <button type="button" :aria-label="t('library.remove') + ' ' + face.name" @click="removeFace(active, face.appId)">×</button>
        </div>
      </div>
    </WristoDialog>
  </div>
</template>

<style scoped>
.shelves, .entry, .entry a { display:flex; align-items:center; gap:10px; }
button { background:transparent; border:0; cursor:pointer; color:#294c3b; min-height:44px; padding:0 4px; font-weight:600; }
button:hover { text-decoration:underline; }
.entries { max-height:55dvh; overflow:auto; }
.entry { padding-block:10px; border-top:1px solid #e6ebe6; }
.entry a { flex:1; color:#163829; font-weight:600; overflow-wrap:anywhere; }
.entry img { border-radius:50%; }
.entry button { width:44px; font-size:22px; }
</style>
