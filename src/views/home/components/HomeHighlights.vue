<template>
  <section class="highlights storefront-container" :aria-label="t('home.highlights.title')">
    <button class="highlights__pause" type="button" :aria-label="t(paused ? 'home.highlights.play' : 'home.highlights.pause')" :aria-pressed="paused" @click="paused = !paused">
      <span aria-hidden="true">{{ paused ? '▶' : 'Ⅱ' }}</span>
    </button>
    <div class="highlights__viewport" :class="{ 'is-paused': paused }">
      <div v-for="(row, index) in rows" :key="index" class="highlights__track" :class="`highlights__track--${index}`">
        <ul v-for="copy in 4" :key="copy" class="highlights__group" :aria-hidden="copy > 1 ? true : undefined">
          <li v-for="(review, reviewIndex) in row" :key="review.name" :lang="review.lang" :class="`bubble--${(reviewIndex + index) % 5}`">
            <span class="review-avatar" aria-hidden="true">{{ review.name.charAt(0) }}</span>
            <q>{{ review.text }}</q>
            <span class="review-name">{{ review.name }}</span>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { homeReviews } from '../data/reviews'
import { useI18n } from '@/i18n'

const { t } = useI18n()
const paused = ref(false)
// Use an explicit original excerpt when provided; retain full reviews in the data file.
const shortReviews = homeReviews
  .filter(review => 'excerpt' in review || review.text.length <= 32)
  .map(review => ({ ...review, text: 'excerpt' in review ? review.excerpt : review.text }))
const rows = [0, 1, 2].map(row => shortReviews.filter((_, index) => index % 3 === row))
</script>

<style scoped>
.highlights { position: relative; margin: 25px auto 0; padding: 0 !important; }
.highlights__viewport { height: 176px; display: flex; flex-direction: column; justify-content: center; gap: 10px; overflow: hidden; mask-image: linear-gradient(90deg, transparent, #000 24px, #000 calc(100% - 24px), transparent); }
.highlights__track { display: flex; width: max-content; animation: review-scroll 65s linear infinite; }
.highlights__track--1 { animation-direction: reverse; animation-duration: 73s; }
.highlights__track--2 { animation-duration: 81s; }
.highlights__group { display: flex; flex-shrink: 0; align-items: center; gap: 12px; margin: 0; padding: 0 12px 0 0; list-style: none; }
.highlights__group li { display: flex; align-items: center; flex-shrink: 0; gap: 9px; height: 44px; padding: 5px 15px 5px 6px; border: 1px solid #e2e6dd; border-radius: 24px; background: #fff; box-shadow: 0 2px 3px #294c3b03; color: #254738; font-size: 13px; white-space: nowrap; letter-spacing: -.1px; }
.highlights__group q { quotes: none; }
.review-avatar { display: grid; place-items: center; flex-shrink: 0; width: 29px; height: 29px; border-radius: 50%; font-size: 11px; font-weight: 600; background: #ede9e2; color: #80705d; }
.review-name { margin-left: 2px; font-size: 10px; color: #717b6e; }
.highlights__group .bubble--1 { background: #eaf0df; border-color: #dce5ce; }
.bubble--1 .review-avatar { background: #dce6ce; color: #61734d; }
.highlights__group .bubble--4 { background: #f6f0e6; border-color: #ebe3d7; }
.bubble--2 .review-avatar { background: #f1e5e4; color: #946664; }
.bubble--3 .review-avatar { background: #e6edf2; color: #607b8b; }
.highlights__pause { position: absolute; z-index: 1; right: 0; top: -12px; width: 25px; height: 25px; padding: 0; border: 1px solid #dce3d5; border-radius: 50%; color: #52644d; background: #f7f8f5; cursor: pointer; font-size: 10px; }
.highlights__pause:focus-visible { outline: 2px solid #294c3b; outline-offset: 3px; }
.is-paused .highlights__track, .highlights:hover .highlights__track, .highlights:focus-within .highlights__track { animation-play-state: paused; }
@keyframes review-scroll { to { transform: translateX(-25%); } }
@media (max-width: 600px) {
  .highlights { margin-top: 18px; }
  .highlights__viewport { height: 170px; mask-image: linear-gradient(90deg, transparent, #000 12px, #000 calc(100% - 12px), transparent); }
  .highlights__group { gap: 10px; padding-right: 10px; }
  .highlights__group li { height: 42px; font-size: 12px; padding-right: 12px; gap: 7px; }
  .review-name { font-size: 9px; }
  .review-avatar { width: 27px; height: 27px; }
}
@media (prefers-reduced-motion: reduce) {
  .highlights__pause { display: none; }
  .highlights__viewport { height: auto; mask-image: none; padding-block: 8px; }
  .highlights__track { width: 100%; animation: none; }
  .highlights__group { flex-wrap: wrap; padding-right: 0; width: 100%; }
  .highlights__group[aria-hidden='true'] { display: none; }
  .highlights__group li { max-width: 100%; height: auto; min-height: 42px; white-space: normal; }
}
</style>
