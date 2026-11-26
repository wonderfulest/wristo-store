<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { FishSpecies } from '@/api/fishing'
import { fishPhoto } from '@/data/fishingPhotos'
const props = defineProps<{ fish: FishSpecies; silhouette?: boolean }>()
const photo = computed(() => fishPhoto(props.fish.id))
const failed = ref(false)
watch(() => props.fish.id, () => { failed.value = false })
</script>
<template>
  <div class="fish-photo" :class="{ silhouette }">
    <img v-if="photo && !failed" :src="photo.src" :alt="`${photo.nameZh} / ${photo.scientificName}`" loading="lazy" decoding="async" @error="failed = true">
    <span v-else role="img" :aria-label="fish.name">—</span>
  </div>
</template>
<style scoped>
.fish-photo{display:flex;align-items:center;justify-content:center;width:100%;aspect-ratio:300/170;padding:12px 0;box-sizing:border-box}
img{display:block;width:100%;height:100%;object-fit:contain}.silhouette img{filter:grayscale(1);opacity:.55}
</style>
