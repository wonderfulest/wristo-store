<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useLocaleStore } from '@/store/locale'
import { getGames, getGame, getGameBoard, type Game, type GameBoard } from '@/api/games'
import GameDial from './GameDial.vue'
import FishingCollection from './FishingCollection.vue'
const route = useRoute()
const locale = useLocaleStore()
const zh = computed(() => locale.currentLocale.startsWith('zh'))
const copy = (en: string, cn: string) => zh.value ? cn : en
const path = (p: string) => route.params.lang ? `/${route.params.lang}${p}` : p
const games = ref<Game[]>([]), game = ref<Game | null>(null), board = ref<GameBoard | null>(null)
const mode = ref(''), loading = ref(false), boardLoading = ref(false), error = ref(''), boardError = ref('')
const expanded = ref(false)
const timing = computed(() => game.value?.key === 'five-second-challenge')
const steps = computed(() => [
  [copy('Start the timer', '开始计时'), copy('Press Select or tap your watch screen.', '按下选择键或轻触表屏。')],
  [copy('Count five seconds', '默数五秒'), copy('The timer stays hidden. Go by feel.', '没有倒计时，凭感觉判断时间。')],
  [copy('Stop and check your time', '停止并查看成绩'), copy('Press or tap again to see how early or late you were.', '再次按键或轻触表屏，看看提前或延后了多少毫秒。')],
])
let generation = 0, boardGeneration = 0
const title = (g: Game) => zh.value ? g.nameZh : g.name
const summary = (g: Game) => zh.value ? (g.summaryZh ?? g.descriptionZh.slice(0, 300)) : (g.summary ?? g.description.slice(0, 300))
const selected = ref('')
const loaded = ref(new Set<string>())
const genres = computed(() => [
  { label: copy('Reflex', '反应挑战'), keys: ['five-second-challenge', 'orbit-lock', 'pocket-wings', 'pocket-dive'] },
  { label: copy('Puzzle', '益智解谜'), keys: ['echo-orbit', '2048', 'box-trail', 'daily-lights'] },
  { label: copy('Casual', '休闲'), keys: ['pocket-fishing', 'camp-days', 'mini-golf', 'pocket-muyu'] },
])
const filters = computed(() => [
  { id: '', label: copy('All games', '全部游戏'), items: games.value },
  ...genres.value.map(({ label, keys }) => ({
    id: keys.join(','), label, items: games.value.filter(g => keys.includes(g.key)),
  })).filter(group => group.items.length),
])
const visibleGames = computed(() => (filters.value.find(group => group.id === selected.value)?.items ?? games.value))
const description = (g: Game) => zh.value ? g.descriptionZh : g.description
const modeLabel = (m: string) => game.value?.key === 'pocket-muyu' ? (m === 'challenge60' ? copy('60-second challenge', '60 秒敲击挑战') : copy('Lifetime merit', '累计功德')) : m === 'touch' ? copy('Touch', '触屏') : m === 'buttons' ? copy('Buttons', '按键') : copy('All time', '总榜')
function score(value: number, elapsedMs?: number) {
  const metric = board.value?.metric
  if (metric === 'trailPoints') {
    const time = elapsedMs == null ? '' : ' · ' + (elapsedMs / 1000).toFixed(3) + ' s'
    const bonus = elapsedMs == null ? 0 : Math.floor(60000000 / (60000 + elapsedMs))
    return (value + bonus / 1000).toFixed(3) + copy(' pts', ' 分') + time
  }
  if (metric === 'shots') {
    const time = elapsedMs == null ? '' : ' · ' + (elapsedMs / 1000).toFixed(3) + ' s'
    return value + copy(value === 1 ? ' shot' : ' shots', ' 杆') + time
  }
  if (metric === 'cycles60') return value + copy(value === 1 ? ' cycle' : ' cycles', ' 次往返')
  if (metric === 'lengthMm') return `${(value / 10).toFixed(1)} cm`
  const units: Record<string, string> = { distanceM: 'm', errorMs: 'ms', steps: copy('steps', '轮'), hits: copy('hits', '次'), nights: copy('nights', '晚'), dodges: copy('dodges', '次'), gold: copy('gold', '金币'), stars: copy('stars', '星'), merit: copy('merit', '功德'), taps60: copy('taps', '次'), floors: copy('floors', '层'), altitude: copy('steps', '步') }
  return `${value.toLocaleString()} ${units[metric || ''] || copy('pts', '分')}`
}
async function loadBoard(refresh = false) {
  if (!game.value || !mode.value) return
  const id = ++boardGeneration, key = game.value.key, selected = mode.value
  boardLoading.value = true; boardError.value = ''
  try { const data = await getGameBoard(key, selected, refresh); if (id === boardGeneration) board.value = data }
  catch { if (id === boardGeneration) boardError.value = copy('Could not load rankings. Please retry.', '排行榜加载失败，请重试。') }
  finally { if (id === boardGeneration) boardLoading.value = false }
}
async function loadPage() {
  expanded.value = false
  const raw = route.params.gameKey
  const id = ++generation; ++boardGeneration; loading.value = true; error.value = ''; board.value = null; game.value = null; mode.value = ''
  try {
    if (typeof raw === 'string') { const data = await getGame(raw); if (id !== generation) return; game.value = data; mode.value = data.modes[0] || 'classic'; void loadBoard() }
    else { const data = await getGames(); if (id === generation) games.value = data.filter(g => Boolean(g.downloadUrl?.trim())) }
  } catch { if (id === generation) error.value = copy('This game is unavailable, or we could not connect. Please try again.', '游戏暂不可用或连接失败，请重试。') }
  finally { if (id === generation) loading.value = false }
}
watch(() => route.params.gameKey, loadPage, { immediate: true })
function changeMode() { expanded.value = false; board.value = null; void loadBoard() }
</script>
<template>
  <main class="arcade" :class="{ catalog: !route.params.gameKey, detail: route.params.gameKey, timing }">
    <div v-if="loading" class="notice" role="status">{{ copy('Loading the arcade…', '正在加载游戏…') }}</div>
    <div v-else-if="error" class="notice" role="alert"><p>{{ error }}</p><button @click="loadPage">{{ copy('Retry', '重试') }}</button> <router-link :to="path('/games')">{{ copy('All games', '全部游戏') }}</router-link></div>
    <template v-else-if="!game">
      <header class="intro">
        <span class="eyebrow">GARMIN CONNECT IQ</span>
        <h1>{{ copy('Pocket Arcade', '腕上游戏厅') }}</h1>
        <p>{{ copy('Discover games for your Garmin watch and see how you rank.', '探索佳明手表小游戏，挑战排行榜。') }}</p>
      </header>
      <div v-if="!games.length" class="notice">{{ copy('New games are on their way.', '新游戏正在准备中。') }}</div>
      <div v-else class="filters" role="group" :aria-label="copy('Game genres', '游戏分类')">
        <button v-for="group in filters" :key="group.id" :aria-pressed="selected === group.id" @click="selected = group.id">
          {{ group.label }} <span>{{ group.items.length }}</span>
        </button>
      </div>
      <section class="games-grid" :aria-label="copy('Games', '游戏')">
        <router-link v-for="(g, i) in visibleGames" :key="g.key" class="game-card" :to="path(`/games/${g.key}`)" :aria-label="title(g)">
          <div class="card-art">
            <GameDial v-if="!g.coverUrl || !loaded.has(g.coverUrl)" :game-key="g.key" />
            <img v-if="g.coverUrl?.trim()" :src="g.coverUrl" alt="" :loading="i < 3 ? 'eager' : 'lazy'"
              :class="{ ready: loaded.has(g.coverUrl) }" @load="loaded.add(g.coverUrl)" @error="loaded.delete(g.coverUrl)">
          </div>
          <div class="card-copy">
            <h2>{{ title(g) }} <span aria-hidden="true">→</span></h2>
            <p>{{ summary(g) }}</p>
          </div>
        </router-link>
      </section>
    </template>
    <template v-else>
      <router-link class="back" :to="path('/games')">← {{ copy('All games', '全部游戏') }}</router-link>
      <section class="detail-hero">
        <div class="hero-copy">
          <span class="eyebrow">GARMIN CONNECT IQ</span>
          <h1>{{ title(game) }}</h1>
          <p>{{ timing && zh ? '凭感觉停下隐藏的计时器，看看你能多接近 5.000 秒。' : summary(game) || description(game) }}</p>
          <a v-if="game.downloadUrl" class="primary" :href="game.downloadUrl" target="_blank" rel="noopener noreferrer">
            {{ copy('Get it on Connect IQ', '前往 Connect IQ 安装') }} ↗
          </a>
          <span v-else class="coming">{{ copy('Store release coming soon', '商店版本即将推出') }}</span>
        </div>
        <div class="hero-art" :class="{ 'has-banner': game.coverUrl && loaded.has(game.coverUrl) }">
          <GameDial v-if="!game.coverUrl || !loaded.has(game.coverUrl)" :game-key="game.key" />
          <img v-if="game.coverUrl?.trim()" :key="game.coverUrl" :src="game.coverUrl" alt=""
            :class="{ ready: loaded.has(game.coverUrl) }" fetchpriority="high"
            @load="loaded.add(game.coverUrl)" @error="loaded.delete(game.coverUrl)">
        </div>
      </section>
      <div class="detail-grid">
        <section class="how">
          <h2>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path fill="#10383f" d="M6 0h8v6h6v8h-6v6H6v-6H0V6h6z"/>
              <path fill="#52d7b7" d="M8 2h4v6h6v4h-6v6H8v-6H2V8h6z"/>
              <path fill="#117568" d="M8 8h4v4H8z"/>
            </svg>
            {{ copy('How to play', '游戏玩法') }}
          </h2>
          <ol v-if="timing">
            <li v-for="([label, hint], i) in steps" :key="i">
              <span aria-hidden="true">0{{ i + 1 }}</span>
              <div><strong>{{ label }}</strong><p>{{ hint }}</p></div>
            </li>
          </ol>
          <details v-if="timing">
            <summary>{{ copy('Full instructions', '完整玩法') }}</summary>
            <p class="instructions">{{ zh ? game.instructionsZh : game.instructions }}</p>
          </details>
          <p v-else class="instructions">{{ zh ? game.instructionsZh : game.instructions }}</p>
          <details v-if="summary(game) && description(game) && description(game) !== summary(game)">
            <summary>{{ copy('About this game', '游戏介绍') }}</summary>
            <p class="instructions">{{ description(game) }}</p>
          </details>
          <p class="devices">{{ copy('Venu 3 · Forerunner 965', '适配 Venu 3 · Forerunner 965') }}</p>
        </section>
        <section class="rankings" :aria-busy="boardLoading">
          <div class="board-head">
            <h2>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path fill="#10383f" fill-rule="evenodd" d="M4 1h12v2h4v6h-2v2h-4v2h-2v3h4v4H4v-4h4v-3H6v-2H2V9H0V3h4zM2 5v3h2V5zm14 0v3h2V5z"/>
                <path fill="#ffbd34" d="M6 3h8v6h-2v2H8V9H6zm0 14h8v1H6z"/>
                <path fill="#fff4bc" d="M7 4h2v4H7z"/>
              </svg>
              {{ copy('Leaderboard', '排行榜') }}
            </h2>
            <button :disabled="boardLoading" @click="loadBoard(true)">
              {{ boardLoading ? copy('Loading…', '加载中…') : copy('Refresh ↻', '刷新 ↻') }}
            </button>
          </div>
          <label v-if="game.modes.length > 1 && game.key !== 'pocket-billiards' && game.key !== 'daily-lights'" class="mode">{{ game.key === 'pocket-muyu' ? copy('Game mode', '游戏模式') : copy('Control mode', '操作模式') }} <select v-model="mode" @change="changeMode"><option v-for="m in game.modes" :key="m" :value="m">{{ modeLabel(m) }}</option></select></label>
          <p class="fine">{{ game.metric === 'shots' ? copy('Fewest shots wins. Faster clears break ties.', '清台杆数越少越好，同杆用时短者优先。') : game.metric === 'errorMs' ? copy('Lowest timing error wins. Equal scores share a rank.', '时间误差越小排名越高，同分并列。') : copy('Highest personal best wins. Equal scores share a rank.', '按个人最好成绩排名，同分并列。') }}</p>
          <p v-if="boardError" role="alert">{{ boardError }}</p><p v-else-if="boardLoading && !board" role="status">{{ copy('Loading rankings…', '正在加载排行榜…') }}</p>
          <template v-if="board"><p class="fine">{{ board.participants.toLocaleString() }} {{ copy('players · Top 100', '位玩家 · 前 100 名') }}</p><div v-if="!board.entries.length" class="empty">{{ copy('The first place is yours to claim. Play a round on your watch to join.', '还没有成绩。在手表上完成一局，争取第一个上榜。') }}</div><div v-else class="board-scroll" tabindex="0" :aria-label="copy('Top 100 rankings', '前 100 名排行榜')"><table><thead><tr><th>{{ copy('Rank', '排名') }}</th><th>{{ copy('Player', '玩家') }}</th><th>{{ copy('Best', '最好成绩') }}</th></tr></thead><tbody><tr v-for="(row, index) in (expanded ? board.entries : board.entries.slice(0, 5))" :key="index" :class="{ mine: row.me }"><td class="rank"><span :class="{ winner: row.rank === 1 }">{{ row.rank }}</span></td><td>{{ row.player }} <span v-if="row.me">{{ copy('(you)', '（你）') }}</span></td><td class="score">{{ score(row.score, row.elapsedMs) }}</td></tr></tbody></table></div>
            <button v-if="board.entries.length > 5" class="more" :aria-expanded="expanded" @click="expanded = !expanded">
              {{ expanded ? copy('Show top 5 ↑', '仅显示前五位 ↑') : copy('View full leaderboard ↓', '展开排行榜 ↓') }}
            </button>
            <p v-if="board.myRank != null" class="my-score">{{ copy('Your rank', '你的排名') }} #{{ board.myRank }} · {{ score(board.myScore ?? 0, board.myElapsedMs) }}</p></template>
          <router-link v-if="game.key === 'pocket-dive'" class="primary" :to="path('/games/link')">{{ copy('Show my name', '展示个人名字') }} ↗</router-link><p v-if="expanded" class="fine footnote">{{ copy('Refresh to see the latest rankings. Scores are reported by players’ watches.', '可手动刷新最新排行榜。成绩由玩家手表上报。') }}</p>
        </section>
      </div>
      <FishingCollection v-if="game.key === 'pocket-fishing'" />
    </template>
  </main>
</template>
<style scoped>
.arcade { --ink: #122a2b; --muted: #506662; max-width: 1240px; margin: auto; padding: 24px 28px 90px; color: var(--ink); }
.eyebrow { font-size: 11px; font-weight: 700; letter-spacing: 2px; color: #126457; }
h1 { line-height: 1.06; }
h2 { font-size: 24px; line-height: 1.25; letter-spacing: -.6px; margin: 0; font-weight: 700; }
button, select, input { font: inherit; padding: 9px 13px; border: 1px solid #c7d4cc; background: white; color: var(--ink); border-radius: 12px; cursor: pointer; }
button:disabled { opacity: .65; cursor: wait; }
:focus-visible { outline: 3px solid #3c9377; outline-offset: 3px; }
.notice { text-align: center; padding: 45px 15px; line-height: 1.8; }
.back { display: inline-block; margin-bottom: 18px; font-size: 14px; font-weight: 600; color: #076f67; text-decoration: none; }
.back:hover { text-decoration: underline; }
.detail-hero {
  display: grid;
  grid-template-columns: 1fr 1.15fr;
  align-items: center;
  gap: 4%;
  background: linear-gradient(105deg,#c3f4e6 30%,#77dcd4);
  border-radius: 24px;
  padding: 36px 4%;
  position: relative;
  isolation: isolate;
  overflow: hidden;
}
.detail-hero::before {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(#076f6730 1.5px, transparent 2px) 0 0 / 12px 12px;
  mask-image: linear-gradient(90deg,transparent 25%,black 80%);
  z-index: -1;
}
.detail-hero h1 { margin: 10px 0 14px; font-size: clamp(36px,4vw,56px); font-weight: 800; letter-spacing: -.05em; text-wrap: balance; }
.detail-hero p { margin: 0; max-width: 420px; color: #275450; line-height: 1.55; }
.primary, .coming { display: inline-block; margin-top: 22px; font-size: 14px; font-weight: 650; }
.primary { background: #076f67; color: white; border-radius: 30px; padding: 14px 22px; text-decoration: none; }
.primary:hover { background: #10383f; }
.hero-art { display: grid; place-items: center; }
.hero-art > * { grid-area: 1 / 1; }
.hero-art :deep(.game-dial) { width: 46%; }
.hero-art img { width: 100%; border-radius: 16px; box-shadow: 0 12px 24px #123f4830; opacity: 0; }
.hero-art img.ready { opacity: 1; }
.detail-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.22fr); gap: 24px; margin-top: 24px; align-items: start; }
.how, .rankings { padding: 30px; background: white; border-radius: 20px; box-shadow: 0 2px 8px #163e3610, 0 0 0 1px #163e3610; }
.detail-grid h2, .board-head, .mode { display: flex; align-items: center; gap: 12px; }
.detail-grid svg { width: 25px; height: 25px; shape-rendering: crispEdges; }
.instructions { margin: 20px 0 0; white-space: pre-line; font-size: 15px; line-height: 1.7; color: #354d4b; overflow-wrap: anywhere; }
details { margin-top: 20px; }
summary { cursor: pointer; color: #076f67; font-weight: 600; }
.board-head { justify-content: space-between; }
.board-head button { background: #e6f6f0; color: #076f67; border: none; font-size: 13px; font-weight: 600; border-radius: 24px; }
.board-head button:hover { background: #c3f4e6; }
.mode { flex-wrap: wrap; margin-top: 20px; font-size: 14px; }
.mode select, .mode input { max-width: 100%; }
.fine { font-size: 13px; line-height: 1.6; color: var(--muted); margin: 14px 0; }
.footnote { border-top: 1px solid #e1e9e3; padding-top: 16px; margin: 22px 0 0; }
.empty, .my-score { padding: 20px; line-height: 1.6; background: #e6f6f0; border-radius: 12px; font-size: 14px; }
.board-scroll { max-height: 520px; overflow: auto; }
table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
th { position: sticky; top: 0; background: #f2f7f5; text-align: left; padding: 12px; font-size: 12px; color: var(--muted); }
td { padding: 15px 12px; border-bottom: 1px solid #e1e9e3; font-size: 14px; }
td:nth-child(2) { overflow-wrap: anywhere; }
th:last-child, td:last-child { text-align: right; }
.rank { font-weight: 700; color: #076f67; width: 15%; }
.score { font-weight: 650; white-space: nowrap; }
.mine, .my-score { font-weight: 700; background: #c3f4e6; }
.arcade :deep(.field-guide) { border-radius: 20px; margin-top: 24px; background: #fff; }
@media (max-width: 900px) {
  .detail-grid { grid-template-columns: minmax(0,1fr); }
  .arcade { padding: 20px 16px 65px; }
}
@media (max-width: 760px) {
  .detail-hero { grid-template-columns: minmax(0,1fr); gap: 22px; padding: 20px 18px 32px; }
  .hero-art { grid-row: 1; }
  .detail-hero::before { top: 90%; }
  .detail-hero h1 { font-size: 34px; }
  .detail-hero p { font-size: 15px; }
  .detail-grid { margin-top: 16px; gap: 16px; }
  .how, .rankings { padding: 20px 16px; }
  .detail-grid h2 { font-size: 20px; gap: 8px; }
  .board-head { flex-wrap: wrap; gap: 8px; }
  .board-head button { padding: 9px; }
  td, th { padding: 12px 6px; }
}

.catalog { padding-top: 30px; }
.intro {
  padding: 50px 5%;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border-radius: 24px;
  background: #c3f4e6;
}
.intro::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background: linear-gradient(90deg,#c3f4e6 39%,transparent 62%), url('./arcade.svg') right center / auto 100% no-repeat;
}
.intro .eyebrow { color: #126457; }
.intro h1 { font-size: clamp(42px,5vw,72px); font-weight: 800; letter-spacing: -.055em; margin: 12px 0; }
.intro p { margin: 0; max-width: min(43%,390px); font-size: 17px; line-height: 1.55; color: #275450; }
.filters { display: flex; flex-wrap: wrap; gap: 8px; margin: 32px 0 22px; }
.filters button { border-radius: 24px; border-color: #dce6e2; font-weight: 600; font-size: 14px; padding: 10px 18px; }
.filters span { margin-left: 5px; opacity: .78; font-size: 12px; }
.filters button:hover { border-color: #08776d; }
.filters button[aria-pressed=true] { background: #076f67; color: white; border-color: transparent; }
.games-grid { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 24px; }
.game-card {
  color: inherit;
  text-decoration: none;
  background: white;
  border-radius: 18px;
  overflow: hidden;
  box-shadow: 0 2px 8px #163e3610, 0 0 0 1px #163e3610;
}
.card-art { overflow: hidden; position: relative; aspect-ratio: 2; background: #d9ede7; display: grid; place-items: center; }
.card-art :deep(.game-dial) { position: absolute; width: 42%; }
.card-art img { position: absolute; width: 100%; height: 100%; object-fit: cover; object-position: left center; opacity: 0; }
.card-art img.ready { opacity: 1; }
.card-copy { padding: 18px 21px 22px; }
.card-copy h2 { display: flex; align-items: center; justify-content: space-between; margin: 0 0 6px; font-size: 21px; }
.card-copy span { color: #08776d; font-size: 24px; }
.card-copy p { margin: 0; color: #506662; font-size: 14px; line-height: 1.6; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.game-card:hover h2 { color: #08776d; }
@media (prefers-reduced-motion:no-preference) {
  .game-card { transition: transform .2s, box-shadow .2s; }
  .game-card:hover { transform: translateY(-4px); box-shadow: 0 12px 22px #163e361a; }
}
@media (max-width: 980px) {
  .games-grid { grid-template-columns: repeat(2,minmax(0,1fr)); }
  .intro { padding-block: 32px; }
}
@media (max-width: 760px) {
  .catalog { padding: 18px 16px 60px; }
  .intro { text-align: center; padding: 24px 12px min(44vw,220px); background: #72dbd3; }
  .intro::before { inset: auto 0 0; height: min(44vw,220px); background: url('./arcade.svg') right bottom / auto 100% no-repeat; }
  .intro p { max-width: 320px; margin: auto; font-size: 15px; }
  .intro h1 { font-size: clamp(32px,10vw,46px); margin: 6px 0; }
  .filters { margin: 20px 0 16px; gap: 6px; }
  .filters button { font-size: 13px; padding: 10px; flex: auto; }
  .filters span { display: none; }
}
@media (max-width: 600px) {
  .games-grid { grid-template-columns: 1fr; gap: 18px; }
}
/* Game details */
.detail { --ink:#101b25; --muted:#596979; padding-top:24px; }
.back { display:inline-block; margin-bottom:22px; font-size:14px; font-weight:600; }
.timing .detail-hero {
  position:relative;
  overflow:hidden;
  padding:clamp(24px,4vw,56px);
  border:0;
  border-radius:26px;
  background:#031427;
  color:white;
  grid-template-columns:minmax(0,1fr) minmax(0,1fr);
  gap:28px;
}
.hero-copy { position:relative; z-index:1; }
.timing .detail-hero .eyebrow { color:#bcff47; }
.detail-hero h1 { font-weight:800; line-height:1; letter-spacing:-.045em; margin:20px 0 16px; }
.timing .detail-hero p { color:#c4ced8; font-size:17px; line-height:1.55; margin:0; }
.timing .detail-hero .primary { background:#bdff49; color:var(--ink); border-radius:40px; font-weight:700; margin-top:26px; }
.timing .detail-hero .primary:hover { background:#d6ff91; }
.timing .detail-hero .coming { color:#c4ced8; }
.timing .detail-hero { min-height:450px; }
.timing .detail-hero::before { display:none; }
.timing .hero-copy { max-width:400px; }
.timing .has-banner {
  position:absolute;
  grid-area:auto;
  inset:0 0 0 auto;
  width:min(48%,440px);
  border-radius:0;
  background:transparent;
  mask-image:linear-gradient(90deg,transparent calc(100% - 398px),black calc(100% - 323px));
}
.timing .has-banner img { border-radius:0; box-shadow:none; height:450px; object-fit:cover; object-position:right; }
.detail-grid { grid-template-columns:1.08fr 1fr; gap:24px; margin-top:24px; align-items:start; }
.detail-grid section { min-width:0; padding:28px 32px; border:1px solid #e2e8eb; background:white; border-radius:22px; box-shadow:0 5px 22px #10283706; }
.detail-grid h2 { display:flex; gap:10px; align-items:center; margin:0; font-weight:700; }
.how ol { padding:0; margin:10px 0; }
.how li { display:flex; gap:16px; align-items:center; padding:20px 0; font-size:17px; }
.how li + li { border-top:1px solid #edf0f2; }
.how li span { flex:none; background:#ecfacf; border-radius:14px; font:bold 16px/46px monospace; width:46px; text-align:center; color:#426407; }
.how li p,.devices,summary { font-size:14px; color:var(--muted); line-height:1.55; margin:5px 0 0; }
summary { cursor:pointer; }
.devices { background:#f5f7f8; padding:13px; border-radius:10px; margin-top:18px; }
.board-head button { font-size:13px; border-radius:24px; }
.rankings button:hover { background:#f0f5f5; }
.rankings .fine { margin:10px 0; font-size:13px; }
.rankings td { padding:9px 4px; overflow-wrap:anywhere; }
.rankings th { padding:10px 4px; text-transform:uppercase; }
.rankings .rank { font:600 14px sans-serif; color:var(--muted); }
.rank span { display:inline-block; width:28px; line-height:28px; text-align:center; }
.winner { background:#fff2cf; color:#8e5900; border-radius:50%; }
.more { width:100%; margin-top:10px; border:none; font-weight:600; font-size:14px; }
@media(max-width:900px) {
  .timing .detail-hero, .detail-grid,.detail-hero { grid-template-columns:1fr; gap:16px; }
  .hero-art { grid-row:1; }
  .timing .detail-hero:has(.has-banner) { padding-top:245px; }
  .timing .has-banner {
    grid-row:auto; width:min(100%,320px);
    inset:0 0 auto; margin:auto;
    height:300px;
    mask-image:linear-gradient(90deg,transparent calc(100% - 265px),black calc(100% - 215px)),linear-gradient(black 57%,transparent 86%);
    mask-composite:intersect;
  }
  .timing .has-banner img { height:300px; }
  .timing .hero-copy { margin:auto; }
}
@media(max-width:600px) {
  .detail { padding:16px 14px 56px; }
  .back { margin-bottom:16px; }
  .detail-hero { border-radius:20px; }
  .detail-hero h1 { font-size:clamp(36px,11vw,48px); margin:14px 0; }
  .detail-hero p { font-size:15px; }
  .detail-hero .primary { display:block; text-align:center; margin-top:20px; }
  .detail-grid { margin-top:16px; }
  .detail-grid section { padding:20px 16px; }
  .detail-grid h2 { font-size:21px; gap:6px; }
  .board-head { gap:4px; }
  .board-head button { padding:9px 6px; }
  .how li { gap:12px; font-size:16px; }
  .how li span { width:38px; line-height:38px; }
}
</style>
