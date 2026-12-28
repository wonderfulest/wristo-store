<script setup lang="ts">
import { translator } from '@/content/watch-faces/words'
import type { FaceRecord } from '@/utils/editorial'

defineProps<{
  page: {
    title: string
    topic: { label: string; intro: string }
    items: FaceRecord[]
    siblings: string[]
    index: number
    start: number
    total: number
  }
}>()
const t = translator('en')
</script>

<template>
  <main class="face-edition design-directory" lang="en">
    <nav class="browse-nav" aria-label="Store">
      <a href="/" class="browse-brand">Wristo<span>.</span></a>
      <a href="/collections#all-designs">All designs</a>
      <a href="/search">Search</a>
      <a href="/support">Help</a>
    </nav>
    <header>
      <p class="edition-label">Design index · {{ page.total }} faces</p>
      <h1>{{ page.title }}</h1>
      <p>{{ page.topic.intro }}</p>
    </header>
    <div class="browse-controls">
      <span>Showing {{ page.start + 1 }}–{{ page.start + page.items.length }} of {{ page.total }}</span>
      <nav v-if="page.siblings.length > 1" aria-label="Page">
        <a v-for="(path, i) in page.siblings" :key="path" :href="path"
          :aria-label="'Page ' + (i + 1)" :aria-current="i === page.index ? 'page' : undefined">{{ i + 1 }}</a>
      </nav>
    </div>
    <ol class="browse-designs" :start="page.start + 1">
      <li v-for="(face, index) in page.items" :key="face.id">
        <a :href="'/app/' + face.id">
          <div class="edition-art">
            <img :src="face.image" :alt="face.name + ' · ' + face.lead"
              width="220" height="220" decoding="async" :loading="index < 4 ? 'eager' : 'lazy'" />
          </div>
          <div>
            <span class="browse-layout">{{ t('clock.' + face.clock) }}</span>
            <h2>{{ face.name }} <span aria-hidden="true">↗</span></h2>
            <p>{{ face.lead }}</p>
          </div>
        </a>
      </li>
    </ol>
    <nav class="browse-controls" aria-label="Continue browsing">
      <a v-if="page.index" rel="prev" :href="page.siblings[page.index - 1]">← Previous</a>
      <a href="/collections#all-designs">All designs</a>
      <a v-if="page.index + 1 < page.siblings.length" rel="next" :href="page.siblings[page.index + 1]">Next →</a>
    </nav>
  </main>
</template>
