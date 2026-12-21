<script setup lang="ts">
import 'element-plus/es/components/dialog/style/css'
import { ElDialog } from 'element-plus'

defineOptions({ inheritAttrs: false })
defineProps<{ title: string; sheet?: boolean }>()
const visible = defineModel<boolean>({ required: true })
let startY = 0

function beginSwipe(event: PointerEvent) {
  startY = event.clientY
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}
</script>

<template>
  <ElDialog
    v-model="visible"
    append-to-body
    align-center
    :title="title"
    class="wristo-dialog"
    :class="{ 'wristo-sheet': sheet }"
    v-bind="$attrs"
  >
    <template #header="{ close, titleId, titleClass }">
      <div v-if="sheet" class="sheet-grip" aria-hidden="true"
        @pointerdown="beginSwipe" @pointerup="($event.clientY - startY > 56) && close()" />
      <slot name="header">
        <h2 :id="titleId" :class="titleClass">{{ title }}</h2>
      </slot>
    </template>
    <slot />
    <template v-if="$slots.footer" #footer><slot name="footer" /></template>
  </ElDialog>
</template>
