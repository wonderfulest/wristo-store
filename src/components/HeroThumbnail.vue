<template>
  <img :src="displayUrl" loading="lazy" decoding="async" @error="onError" />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { heroThumbnail } from '@/utils/productImage'

const props = defineProps<{ src: string }>()
const emit = defineEmits<{ error: [event: Event] }>()
const failed = ref('')
const displayUrl = computed(() => failed.value === props.src ? props.src : heroThumbnail(props.src))

function onError(event: Event) {
  if (displayUrl.value !== props.src) failed.value = props.src
  else emit('error', event)
}
</script>
