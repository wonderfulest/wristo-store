<script setup lang="ts">
import "./store-blog.css"
defineProps<{ file: string }>()
// Only bundled editorial HTML is rendered here.
const pages = import.meta.glob('../../content/blog/*.html', {
  eager: true,
  query: '?raw',
  import: 'default',
})
</script>

<template>
  <article class="store-blog" lang="en" v-html="pages[`../../content/blog/${file}`]" />
</template>
