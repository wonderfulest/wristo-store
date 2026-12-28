<script setup lang="ts">
import HeroThumbnail from '@/components/HeroThumbnail.vue'
import CuratedEntrances from '@/components/CuratedEntrances.vue'
import collections from '@/content/collections.json'
import topics from '@/content/watch-faces/browse.json'
import { hub, type Collection } from '@/utils/collectionSearch'

const props = defineProps<{ page?: Collection }>()
function track(appId: number) {
  const gtag = (window as Window & {gtag?: (...args: unknown[]) => void}).gtag
  gtag?.('event', 'select_curated_product', { collection_slug: props.page?.slug, app_id: String(appId) })
}
</script>

<template>
  <article class="face-edition" lang="en">
    <nav class="edition-trail" aria-label="Breadcrumb">
      <a href="/">Wristo</a>
      <template v-if="page"><span>/</span><a href="/collections">Collections</a></template>
      <span>/</span>{{ page?.title || 'Collections' }}
    </nav>

    <template v-if="page">
      <header class="edition-opening">
        <div>
          <p class="edition-label">The Wristo edit · {{ page.products.length }} selected faces</p>
          <h1>{{ page.title }}</h1>
          <p>{{ page.description }}</p>
          <a class="edition-jump" href="#selected-faces">Compare the designs <span aria-hidden="true">↓</span></a>
        </div>
        <a class="edition-cover" :href="'/app/' + page.products[0].appId" @click="track(page.products[0].appId)">
          <img :src="page.products[0].image" :alt="page.products[0].name + ' watch face'"
            width="390" height="390" fetchpriority="high" />
          <span>{{ page.products[0].name }} ↗</span>
        </a>
      </header>
      <section class="edition-note">
        <h2>{{ page.headline }}</h2>
        <p>{{ page.guide }}</p>
      </section>
      <ol id="selected-faces" aria-label="Selected watch faces">
        <li v-for="(product,index) in page.products" :key="product.appId">
          <a :href="'/app/' + product.appId" @click="track(product.appId)">
            <div class="edition-art">
              <span aria-hidden="true" class="edition-no">{{ String(index + 1).padStart(2, '0') }}</span>
              <HeroThumbnail :src="product.image" :alt="product.name + ' watch face preview'" width="280" height="280" />
            </div>
            <h2>{{ product.name }} <span aria-hidden="true">↗</span></h2>
            <p>{{ product.reason }}</p>
          </a>
        </li>
      </ol>
      <section class="edition-note">
        <h2>{{ page.question }}</h2>
        <div>
          <p>{{ page.answer }}</p>
          <a href="/blog/garmin-watch-face-compatibility-guide">How to check your watch model →</a>
        </div>
      </section>
      <nav class="edition-related" aria-label="Other collections">
        <a href="/collections">All collections →</a>
        <a href="/collections#all-designs">Browse by design →</a>
        <a v-for="item in collections.filter(c => c.slug !== page!.slug)" :key="item.slug"
          :href="'/collections/' + item.slug">{{ item.title }}</a>
      </nav>
    </template>

    <template v-else>
      <header class="edition-directory">
        <p class="edition-label">The Wristo edit</p>
        <h1>{{ hub.title }}</h1>
        <p>{{ hub.description }}</p>
        <a class="edition-jump" href="#all-designs">Browse by design <span aria-hidden="true">↓</span></a>
      </header>
      <CuratedEntrances />
      <section id="all-designs">
        <h2>Browse by design</h2>
        <p>Find a particular subject or compare layouts across the full watch face catalog.</p>
        <nav aria-label="Watch face designs">
          <a v-for="topic in topics" :key="topic.slug" :href="'/browse/' + topic.slug + '.html'">
            {{ topic.label }} <span aria-hidden="true">↗</span>
          </a>
        </nav>
      </section>
      <nav class="edition-related" aria-label="Device guides">
        <a href="/garmin-fenix-8-watch-faces.html">Fenix 8 guide →</a>
        <a href="/garmin-forerunner-970-watch-faces.html">Forerunner 970 guide →</a>
        <a href="/support">Installation help →</a>
      </nav>
    </template>
  </article>
</template>
