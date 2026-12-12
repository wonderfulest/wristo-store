<script setup lang="ts">
const paths={
search:'M20.5 20.5 16 16 M17.5 10.5a7 7 0 1 0-14 0 7 7 0 0 0 14 0',
heart:'M12 20.5 3.6 12C-2 5.3 6.8-1 12 5.8 17.2-1 26 5.3 20.4 12Z',
bag:'M4.5 7.5h15l1 13H3.5z M8.5 9V6a3.5 3.5 0 0 1 7 0v3',
filter:'M3 7h4m5 0h9M3 17h9m5 0h4M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M17 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
down:'M6 9l6 6 6-6',right:'M9 5l7 7-7 7',arrow:'M3 12h17m-7-7 7 7-7 7',
watch:'M8 5l1-3h6l1 3m0 14-1 3H9l-1-3M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 8v4l3 1.5',
user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-1a8 6 0 1 1 16 0v1',
grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
spark:'M10 4Q11 12 19 13Q11 14 10 22Q9 14 1 13Q9 12 10 4ZM19 1Q19 5 23 5Q19 5 19 9Q19 5 15 5Q19 5 19 1Z',
code:'M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M3 12h18',
close:'M5 5l14 14M5 19 19 5',check:'M4 12l5 5L20 6',
settings:'M4 6h10m4 0h2M4 12h3m4 0h9M4 18h10m4 0h2M18 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M11 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l4 2',
receipt:'M5 2l3 2 4-2 4 2 3-2v20l-3-2-4 2-4-2-3 2zM9 9h6m-6 5h4'}

defineProps<{ name: keyof typeof paths; size?: number }>()
</script>
<template>
  <svg :width="size || 21" :height="size || 21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path :d="paths[name]" />
  </svg>
</template>
