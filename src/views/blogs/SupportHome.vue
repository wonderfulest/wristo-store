<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { getFaqGuideTocTree, buildFaqGuidePath } from '@/content/faq-guides'
import { applySeo } from '@/seo'
import { normalizeLocale } from '@/store/locale'
import { supportHome } from '@/content/support-home'

const route = useRoute()
const lang = computed(() => normalizeLocale(route.params.lang))
const copy = computed(() => supportHome[lang.value])
const query = ref('')
const category = ref('')
const icons = [
  'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  'M3 5h18v14H3zM3 10h18M7 15h3',
  'M4 7h4m4 0h8M4 17h9m4 0h3M8 5h4v4H8zM13 15h4v4h-4z',
  'M20 10a8 8 0 0 0-14-3L4 10m0-5v5h5m-5 4a8 8 0 0 0 14 3l2-3m0 5v5h-5',
]
const groups = computed(() =>
  getFaqGuideTocTree(lang.value).filter((n) => n.children?.length),
)
const guides = computed(() =>
  groups.value.flatMap((group) =>
    (group.children || []).flatMap((node) => {
      const post = node.post
      const tr =
        post?.translations.find((t) => t.lang === lang.value) ||
        post?.translations.find((t) => t.lang === 'en')
      return tr?.slug
        ? [
            {
              group: group.title,
              title: node.title,
              summary: tr.summary || '',
              url: buildFaqGuidePath(lang.value, tr.slug),
            },
          ]
        : []
    }),
  ),
)
const guideSlugs = [
  'install-sync',
  'activation-code',
  'activation-code',
  'settings-data-units',
  'bluetooth-online-data-sync',
]
const questions = computed(() =>
  copy.value.questions.map(([title, answer], index) => [
    title,
    answer,
    guideSlugs[index],
  ]),
)
watch(lang, () => {
  query.value = ''
  category.value = ''
})
const keyword = computed(() => query.value.trim().toLowerCase())
const results = computed(() =>
  guides.value.filter((g) =>
    category.value
      ? g.group === category.value
      : keyword.value &&
        [g.group, g.title, g.summary]
          .join(' ')
          .toLowerCase()
          .includes(keyword.value),
  ),
)
const matches = computed(() =>
  category.value
    ? []
    : questions.value.filter(([title, answer]) =>
        (title + answer).toLowerCase().includes(keyword.value),
      ),
)
function select(title: string) {
  query.value = ''
  category.value = category.value === title ? '' : title
}
</script>
<template>
  <main
    :key="lang"
    :lang="lang"
    @vue:mounted="
      applySeo({
        title: copy.title + ' | Wristo',
        description: groups.map((group) => group.title).join(' · '),
        path: buildFaqGuidePath(lang, undefined),
      })
    "
  >
    <section>
      <div>
        <small>WRISTO SUPPORT</small>
        <h1>{{ copy.heading }}</h1>
        <aside>
          <svg viewBox="0 0 24 24">
            <circle cx="10" cy="10" r="7" />
            <path d="m15 15 6 6" /></svg
          ><input
            type="search"
            :aria-label="copy.search"
            :placeholder="copy.search"
            v-model="query"
            @input="category = ''"
          />
        </aside>
      </div>
      <figure aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="10" />
          <path d="m7 12 3 3 7-7" />
        </svg>
      </figure>
    </section>
    <nav :aria-label="copy.topics">
      <button
        v-for="(group, j) in groups"
        :key="group.id"
        :aria-pressed="category === group.title"
        @click="select(group.title)"
      >
        <i
          ><svg viewBox="0 0 24 24"><path :d="icons[j]" /></svg></i
        >{{ group.title }}<span>›</span>
      </button>
    </nav>
    <h2 aria-live="polite">
      {{ category || (keyword ? copy.results : copy.faq) }}
    </h2>
    <details v-for="[title, answer, slug] in matches" :key="title">
      <summary>{{ title }}<span aria-hidden="true">＋</span></summary>
      <p>
        {{ answer }}
        <RouterLink :to="buildFaqGuidePath(lang, slug)"
          >{{ copy.guide }} →</RouterLink
        >
      </p>
    </details>
    <RouterLink class="guide" v-for="g in results" :key="g.url" :to="g.url"
      >{{ g.title }}<span>›</span></RouterLink
    >
    <p v-if="!matches.length && !results.length">
      {{ copy.empty }}
    </p>
    <footer>
      {{ copy.more
      }}<RouterLink :to="`/${lang}/contact`">{{ copy.contact }} ↗</RouterLink>
    </footer>
  </main>
</template>
<style scoped>
main {
  width: min(1080px, 91%);
  margin: 30px auto;
  color: #142824;
  font-size: 15px;
}
section,
footer,
button,
summary,
.guide,
aside {
  display: flex;
  align-items: center;
}
a,
i {
  color: #007b5c;
}
section {
  position: relative;
  overflow: hidden;
  background: linear-gradient(112deg, #eff9f6, #c3f3df);
  border-radius: 26px;
  padding: 52px;
  isolation: isolate;
}
small {
  color: #00785b;
  font: bold 12px Arial;
  letter-spacing: 2px;
}
h1 {
  font-size: 40px;
  margin: 12px 0 26px;
  letter-spacing: -1px;
}
aside {
  color: #74837f;
  background: white;
  border-radius: 14px;
  width: 450px;
  padding: 17px;
  gap: 12px;
  box-shadow: 0 6px 20px #1546370c;
}
svg {
  width: 22px;
  height: 22px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}
figure {
  position: absolute;
  margin: 0;
  right: 8%;
  width: 262px;
  aspect-ratio: 170/236;
  background: url(/images/activation-venu3.png) center/contain no-repeat;
  transform: rotate(17deg);
  mix-blend-mode: multiply;
  filter: drop-shadow(10px 15px 12px #06372738);
  display: grid;
  place-items: center;
  z-index: -1;
}
figure:before {
  content: '';
  position: absolute;
  width: 68%;
  aspect-ratio: 1;
  background: #071915;
  border-radius: 50%;
  z-index: -1;
}
figure svg {
  width: 43%;
  height: auto;
  transform: rotate(-17deg);
  color: #61f3bb;
  stroke-width: 1.3;
}
section:before {
  content: '';
  position: absolute;
  right: calc(8% - 69px);
  width: 400px;
  height: 400px;
  border-radius: 50%;
  z-index: -2;
  background: #ffffff44;
  box-shadow:
    0 0 0 32px #ffffff38,
    0 0 0 68px #ffffff30;
}
nav {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin: 24px 0 42px;
}
button,
footer {
  border: 1px solid #dfe8e5;
  border-radius: 16px;
  padding: 22px 18px;
  gap: 13px;
  font-weight: 600;
  font-size: 16px;
}
i {
  display: grid;
  place-items: center;
  background: #e6f8f1;
  width: 42px;
  height: 42px;
  border-radius: 13px;
}
span {
  margin-left: auto;
  color: #78918a;
  font: 22px Arial;
}
h2 {
  font-size: 24px;
  margin: 0 0 10px;
}
summary,
.guide {
  padding: 20px 2px;
  border-bottom: 1px solid #e5edea;
  font-size: 16px;
}
footer {
  margin: 34px 0;
  background: #f5f9f8;
  border: 0;
  padding: 26px;
}
footer a {
  margin-left: auto;
  font-size: 14px;
}
@media (max-width: 850px) {
  section {
    padding: 28px 19px;
    border-radius: 19px;
  }
  h1 {
    font-size: 23px;
    margin: 9px 0 23px;
  }
  small {
    font-size: 9px;
  }
  aside {
    width: 100%;
    padding: 13px;
    font-size: 14px;
  }
  section div {
    width: 100%;
  }
  figure {
    width: 104px;
    right: 1%;
    top: -18px;
  }
  section:before {
    right: -45px;
    width: 200px;
    height: 200px;
  }
  nav {
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin: 16px 0 28px;
  }
  button {
    padding: 14px 9px;
    font-size: 14px;
    gap: 7px;
  }
  i {
    width: 32px;
    height: 32px;
  }
  button span {
    display: none;
  }
  summary,
  .guide,
  footer {
    font-size: 14px;
    padding: 16px 0;
  }
  footer {
    padding: 16px;
  }
  h2 {
    font-size: 20px;
  }
}

button,
summary {
  cursor: pointer;
  color: inherit;
}
button {
  background: white;
  font-family: inherit;
}
button:hover,
button[aria-pressed='true'],
aside:focus-within {
  border-color: #009870;
  box-shadow: 0 0 0 2px #00987025;
}
button[aria-pressed='true'] {
  background: #effaf6;
}
input {
  width: 100%;
  min-width: 0;
  border: none;
  outline: none;
  font: inherit;
  background: transparent;
  color: #142824;
}
summary::-webkit-details-marker {
  display: none;
}
details[open] span {
  transform: rotate(45deg);
}
p {
  line-height: 1.9;
  color: #48635c;
  margin: 14px 0;
}
.guide {
  color: inherit;
}
summary:hover,
a:hover {
  color: #00815e;
}
@media (max-width: 1020px) {
  nav {
    grid-template-columns: repeat(2, 1fr);
  }
}
@media (max-width: 850px) {
  input {
    font-size: 16px;
  }
  input::placeholder {
    font-size: 14px;
  }
  figure {
    right: 0;
  }
  main {
    margin: 16px auto;
  }
}
@media (max-width: 370px) {
  figure {
    width: 82px;
  }
  button {
    font-size: 13px;
    padding: 12px 4px;
  }
}
main:not(:lang(zh)) button {
  text-align: left;
  font-size: 15px;
  line-height: 1.3;
}
i {
  flex: none;
}
@media (max-width: 850px) {
  main:not(:lang(zh)) h1 {
    max-width: calc(100% - 84px);
    line-height: 1.15;
  }
  main:not(:lang(zh)) button {
    font-size: 13px;
    overflow-wrap: anywhere;
  }
  main:not(:lang(zh)) figure {
    top: -30px;
  }
}
main nav button {
  min-width: 0;
  hyphens: auto;
  overflow-wrap: anywhere;
}
footer {
  flex-wrap: wrap;
}
@media (min-width: 851px) {
  section div {
    max-width: 64%;
  }
  aside {
    max-width: 100%;
  }
}
</style>
