<script setup lang="ts">
import HeroThumbnail from '@/components/HeroThumbnail.vue'
import collections from '@/content/collections.json'
</script>

<template>
  <ol class="editions-index">
    <li v-for="(item,index) in collections" :key="item.slug">
      <a :href="'/collections/' + item.slug">
        <span aria-hidden="true" class="edition-no">{{ String(index + 1).padStart(2,'0') }}</span>
        <div>
          <h2>{{ item.title }}</h2>
          <p>{{ item.description }}</p>
        </div>
        <div class="edition-samples">
          <HeroThumbnail v-for="face in item.products.slice(0,3)" :key="face.appId"
            :src="face.image" :alt="face.name" width="104" height="104" />
        </div>
        <span class="edition-arrow" aria-hidden="true">↗</span>
      </a>
    </li>
  </ol>
</template>
