<script setup lang="ts">
import HeroThumbnail from '@/components/HeroThumbnail.vue'
import type { FaceSection } from '@/utils/editorial'

defineProps<{ guide: FaceSection }>()
</script>

<template>
  <article class="face-guide" :lang="guide.locale">
    <div class="face-spec">
      <section>
        <h2>{{ guide.headings.details }}</h2>
        <dl>
          <div v-for="item in guide.features" :key="item.label">
            <dt>{{ item.label }}</dt><dd>{{ item.text }}</dd>
          </div>
        </dl>
      </section>
      <section>
        <h2>{{ guide.headings.wear }}</h2>
        <p v-for="scene in guide.scenes" :key="scene">{{ scene }}</p>
      </section>
    </div>
    <section id="faq">
      <h2>{{ guide.headings.faq }}</h2>
      <details v-for="item in guide.questions" :key="item.question">
        <summary>{{ item.question }}</summary>
        <p>{{ item.answer }}</p>
      </details>
    </section>
    <section v-if="guide.related.length">
      <h2>{{ guide.headings.similar }}</h2>
      <div class="face-comparisons">
        <RouterLink v-for="peer in guide.related" :key="peer.href" :to="peer.href">
          <HeroThumbnail :src="peer.image" :alt="peer.alt" width="140" height="140" />
          <div>
            <h3>{{ peer.name }} <span aria-hidden="true">↗</span></h3>
            <p>{{ peer.summary }}</p>
          </div>
        </RouterLink>
      </div>
    </section>
    <nav :aria-label="guide.headings.more">
      <a v-for="link in guide.links" :key="link.href" :href="link.href">{{ link.text }} <span aria-hidden="true">→</span></a>
    </nav>
  </article>
</template>

<style scoped>
.face-guide {
  width: min(100%, 1050px);
  margin: clamp(28px, 5vw, 68px) auto 16px;
  color: var(--color-ink);
  overflow-wrap: anywhere;
}
.face-guide > section, .face-spec { border-top: 1px solid var(--color-line); padding: 32px 0; }
h2 { margin: 0 0 22px; font-size: clamp(21px, 2.1vw, 28px); font-weight: 620; line-height: 1.25; letter-spacing: -.025em; }
p, dl { margin: 0; font-size: 16px; line-height: 1.6; }
p { color: var(--color-muted); }
p + p { margin-top: 12px; }
.face-spec { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 7%; }
dl > div { display: grid; grid-template-columns: 34% 1fr; gap: 14px; padding: 8px 0; }
dl > div:first-child { padding-top: 0; }
dt { color: var(--color-muted); }
dd { margin: 0; font-weight: 520; }
summary { cursor: pointer; list-style: none; display: flex; justify-content: space-between; gap: 20px; font-size: 17px; line-height: 1.5; padding: 15px 0; font-weight: 560; }
summary::-webkit-details-marker { display: none; }
summary::after { content: '+'; font-weight: 400; color: var(--color-brand); }
details[open] summary::after { content: '−'; }
details + details { border-top: 1px solid var(--color-line); }
details p { max-width: 76ch; margin: 0 0 18px; }
.face-comparisons { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: clamp(18px,3vw,40px); }
a { color: inherit; text-decoration: none; }
a:focus-visible, summary:focus-visible { outline: 2px solid var(--color-brand); outline-offset: 4px; }
.face-comparisons img { display: block; width: min(100%,180px); height: auto; aspect-ratio: 1; object-fit: contain; margin: 8px auto 22px; }
h3 { font-size: 19px; font-weight: 600; line-height: 1.3; margin: 0 0 10px; }
a:hover h3, nav a:hover { text-decoration: underline; text-underline-offset: 4px; }
.face-comparisons p { font-size: 14px; }
nav { display: flex; gap: 16px 28px; flex-wrap: wrap; font-weight: 560; color: var(--color-brand-strong); }
@media(max-width: 720px) {
  .face-spec, .face-comparisons { grid-template-columns: minmax(0,1fr); gap: 24px; }
  .face-comparisons a { display: grid; grid-template-columns: 26% 1fr; gap: 16px; align-items: center; }
  .face-comparisons img { margin: 0; }
  h2 { margin-bottom: 16px; }
  h3 { font-size: 17px; margin-bottom: 6px; }
  .face-guide > section, .face-spec { padding: 24px 0; }
  p, dl, summary { font-size: 15px; }
}
</style>
