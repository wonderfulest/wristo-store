<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import collections from '@/content/collections.json'
import CollectionReading from './CollectionReading.vue'
const route = useRoute()
const collection = computed(() => collections.find(item => item.slug === route.params.slug))
</script>

<template>
  <CollectionReading :page="collection" />
</template>
