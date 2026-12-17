<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { getFaqGuideTocTree, buildFaqGuidePath } from '@/content/faq-guides'
import { applySeo } from '@/seo'
import BlogPost from './BlogPost.vue'

const route = useRoute()
const query = ref('')
const category = ref('')
const icons = [
  'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  'M3 5h18v14H3zM3 10h18M7 15h3',
  'M4 7h4m4 0h8M4 17h9m4 0h3M8 5h4v4H8zM13 15h4v4h-4z',
  'M20 10a8 8 0 0 0-14-3L4 10m0-5v5h5m-5 4a8 8 0 0 0 14 3l2-3m0 5v5h-5',
]
const groups = getFaqGuideTocTree('zh').filter((n) => n.children?.length)
const guides = groups.flatMap((group) =>
  (group.children || []).flatMap((node) => {
    const post = node.post
    const tr =
      post?.translations.find((t) => t.lang === 'zh') ||
      post?.translations.find((t) => t.lang === 'en')
    return tr?.slug
      ? [
          {
            group: group.title,
            title: node.title,
            summary: tr.summary || '',
            url: buildFaqGuidePath('zh', tr.slug),
          },
        ]
      : []
  }),
)
const questions = [
  [
    '如何将表盘安装到 Garmin 手表？',
    '在 Wristo 选择表盘，跳转到 Connect IQ 商店，选择手表并安装。打开 Garmin Connect 同步后，在手表上切换表盘。',
    'install-sync',
  ],
  [
    '在哪里输入手表上的激活码？',
    '打开激活页面，输入购买邮箱和手表显示的 6 位激活码，完成后同步 Garmin Connect。',
    'activation-code',
  ],
  [
    '已经购买，为什么手表仍提示激活？',
    '请先确认登录邮箱与购买时一致，再用手表当前显示的激活码恢复授权并同步。',
    'activation-code',
  ],
  [
    '如何更改表盘颜色和数据字段？',
    '在 Connect IQ 中打开已安装的表盘，进入设置，调整可用的颜色和数据字段，保存并同步。',
    'settings-data-units',
  ],
  [
    '天气数据没有更新，怎么办？',
    '检查手机蓝牙和网络连接，确认 Garmin Connect 可以在后台运行并使用定位，再手动同步。',
    'bluetooth-online-data-sync',
  ],
]
const keyword = computed(() => query.value.trim().toLowerCase())
const results = computed(() =>
  guides.filter((g) =>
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
    : questions.filter(([title, answer]) =>
        (title + answer).toLowerCase().includes(keyword.value),
      ),
)
function select(title: string) {
  query.value = ''
  category.value = category.value === title ? '' : title
}
</script>
<template>
  <BlogPost v-if="route.params.lang !== 'zh'" />
  <main
    v-else
    @vue:mounted="
      applySeo({
        title: '支持中心 | Wristo',
        description: '查找 Garmin 表盘安装、激活、购买、设置和同步指南。',
        path: '/zh/support',
      })
    "
  >
    <section>
      <div>
        <small>WRISTO SUPPORT</small>
        <h1>有什么可以帮你？</h1>
        <aside>
          <svg viewBox="0 0 24 24">
            <circle cx="10" cy="10" r="7" />
            <path d="m15 15 6 6" /></svg
          ><input
            type="search"
            aria-label="搜索帮助"
            placeholder="搜索安装、激活、同步等问题"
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
    <nav aria-label="帮助分类">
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
      {{ category || (keyword ? '搜索结果' : '常见问题') }}
    </h2>
    <details v-for="[title, answer, slug] in matches" :key="title">
      <summary>{{ title }}<span aria-hidden="true">＋</span></summary>
      <p>
        {{ answer }}
        <RouterLink :to="buildFaqGuidePath('zh', slug)">查看指南 →</RouterLink>
      </p>
    </details>
    <RouterLink class="guide" v-for="g in results" :key="g.url" :to="g.url"
      >{{ g.title }}<span>›</span></RouterLink
    >
    <p v-if="!matches.length && !results.length">
      没有找到相关内容，请换个关键词或联系支持团队。
    </p>
    <footer>
      还需要帮助？<RouterLink to="/zh/contact">联系支持团队 ↗</RouterLink>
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
</style>
