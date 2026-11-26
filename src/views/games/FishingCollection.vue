<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/store/user'
import { useLocaleStore } from '@/store/locale'
import { redirectToSsoLogin } from '@/utils/ssoRedirect'
import { getFishingCatalog, getFishingCollection, type FishSpecies, type FishRecord, type Habitat } from '@/api/fishing'
import FishPhoto from './FishPhoto.vue'
import { fishPhoto } from '@/data/fishingPhotos'
import descriptions from '@/data/fishingDescriptions.json'
const route = useRoute(), router = useRouter(), user = useUserStore(), locale = useLocaleStore()
const zh = computed(() => locale.currentLocale.startsWith('zh'))
const copy = (en: string, cn: string) => zh.value ? cn : en
const fish = ref<FishSpecies[]>([]), records = ref<FishRecord[]>([])
const loading = ref(false), personalLoading = ref(false), error = ref(''), personalError = ref(''), linked = ref(false)
const habitat = ref<Habitat | 'all'>('all'), mine = ref(false), selected = ref<number | null>(null), shareBusy = ref(false), shareError = ref('')
const dialog = ref<HTMLDialogElement | null>(null), illustration = ref<HTMLElement | null>(null)
const waters: Habitat[] = ['lake', 'river', 'coast']
const waterName = (key: Habitat) => ({ lake: copy('Lake', '湖泊'), river: copy('River', '河流'), coast: copy('Coast', '海岸') })[key]
const rarityName = (key: FishSpecies['rarity']) => ({ common: copy('Common', '常见'), uncommon: copy('Uncommon', '少见'), rare: copy('Rare', '稀有'), legendary: copy('Legendary', '传说') })[key]
const title = (f: FishSpecies) => { const photo = fishPhoto(f.id); return zh.value ? (photo?.nameZh ?? f.nameZh) : (photo?.name ?? f.name) }
const byId = computed(() => new Map(records.value.map(r => [r.id, r])))
const caught = (id: number) => (byId.value.get(id)?.count ?? 0) > 0
const count = computed(() => fish.value.filter(f => caught(f.id)).length)
const filtered = computed(() => fish.value.filter(f => (habitat.value === 'all' || f.habitat === habitat.value) && (!mine.value || caught(f.id))))
const current = computed(() => fish.value.find(f => f.id === selected.value))
const description = computed(() => descriptions.find(item => item.id === selected.value))
const record = computed(() => selected.value === null ? undefined : byId.value.get(selected.value))
const waterCount = (key: Habitat) => fish.value.filter(f => f.habitat === key && caught(f.id)).length
const waterTotal = (key: Habitat) => fish.value.filter(f => f.habitat === key).length
const date = (r?: FishRecord) => r?.historical ? copy('Historical collection', '历史收藏') : r?.firstCaughtAt ? new Date(r.firstCaughtAt * 1000).toLocaleDateString(zh.value ? 'zh-CN' : 'en-US') : '—'
const link = computed(() => `${route.params.lang ? `/${route.params.lang}` : ''}/games/link?game=pocket-fishing`)
let catalogGeneration = 0, personalGeneration = 0
async function loadCatalog() {
  const id = ++catalogGeneration; loading.value = true; error.value = ''
  try { const result = await getFishingCatalog(); if (id === catalogGeneration) fish.value = result.fish }
  catch { if (id === catalogGeneration) error.value = copy('The field guide could not load. Please retry.', '图鉴加载失败，请重试。') }
  finally { if (id === catalogGeneration) loading.value = false }
}
async function loadPersonal() {
  const id = ++personalGeneration; records.value = []; linked.value = false; personalError.value = ''; personalLoading.value = false
  if (!user.userInfo) { mine.value = false; return }
  personalLoading.value = true
  try { const result = await getFishingCollection(); if (id === personalGeneration) { records.value = result.fish; linked.value = result.linked } }
  catch { if (id === personalGeneration) personalError.value = copy('Your collection could not load. Please retry.', '个人收藏加载失败，请重试。') }
  finally { if (id === personalGeneration) personalLoading.value = false }
}
function open(f: FishSpecies) {
  void router.replace({ query: { ...route.query, fish: String(f.id) } })
}
function close() {
  dialog.value?.close(); selected.value = null
  const query = { ...route.query }; delete query.fish
  void router.replace({ query })
}
watch([() => route.query.fish, fish], async ([value]) => {
  const id = typeof value === 'string' && /^(0|[1-9]\d*)$/.test(value) ? Number(value) : -1
  const chosen = fish.value.find(item => item.id === id)
  if (!chosen) { dialog.value?.close(); selected.value = null; return }
  selected.value = chosen.id; shareError.value = ''
  await nextTick()
  if (selected.value === chosen.id && !dialog.value?.open) dialog.value?.showModal()
}, { immediate: true, flush: 'post' })
async function downloadCard() {
  if (!current.value || !record.value?.count || shareBusy.value) return
  const chosen = current.value, owned = { ...record.value }, ownerId = user.userInfo?.id, exportGeneration = personalGeneration
  const photo = fishPhoto(chosen.id)
  if (!photo) return
  shareBusy.value = true; shareError.value = ''
  try {
    const img = new Image(); img.src = photo.src; await img.decode()
    const canvas = document.createElement('canvas'); canvas.width = 1000; canvas.height = 1250
    const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Canvas unavailable')
    ctx.fillStyle = '#f5f1e6'; ctx.fillRect(0, 0, 1000, 1250)
    ctx.strokeStyle = '#acb5a1'; ctx.lineWidth = 2; ctx.strokeRect(35, 35, 930, 1180)
    ctx.fillStyle = '#234a40'; ctx.font = '22px sans-serif'; ctx.fillText('WRISTO / POCKET FISHING', 80, 110)
    ctx.font = '24px sans-serif'; ctx.fillText(`${waterName(chosen.habitat)} · ${rarityName(chosen.rarity)}`, 80, 175)
    const scale = Math.min(900 / img.naturalWidth, 510 / img.naturalHeight)
    const width = img.naturalWidth * scale, height = img.naturalHeight * scale
    ctx.drawImage(img, 50 + (900 - width) / 2, 220 + (510 - height) / 2, width, height)
    ctx.font = 'bold 58px serif'; ctx.fillText(title(chosen), 80, 800, 840)
    ctx.font = 'italic 23px serif'; ctx.fillText(photo.scientificName, 80, 840, 840)
    ctx.font = '30px sans-serif'; ctx.fillText(`${copy('Personal best', '最大尺寸')}  ${(owned.bestMm / 10).toFixed(1)} cm`, 80, 885)
    ctx.fillText(`${copy('Caught', '捕获次数')}  ${owned.count}`, 80, 945)
    ctx.font = '23px sans-serif'; ctx.fillText(`${copy('First catch', '首次捕获')}  ${date(owned)}`, 80, 1005)
    ctx.font = '18px sans-serif'; ctx.fillText(`Photo: ${photo.author} · ${photo.license}`, 80, 1060, 840)
    ctx.fillText(photo.sourceShortUrl, 80, 1090, 840)
    ctx.fillText(photo.licenseUrl, 80, 1120, 840)
    ctx.font = '16px sans-serif'; ctx.fillText('Background removed; card adaptation under the photo license.', 80, 1150, 840)
    ctx.fillText('www.wristo.io/games/pocket-fishing', 80, 1180)
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Export failed')), 'image/png'))
    // A signed-out/replaced account must not finish exporting the previous account's data.
    if (!user.userInfo || user.userInfo.id !== ownerId || personalGeneration !== exportGeneration || personalLoading.value || !caught(chosen.id)) return
    const url = URL.createObjectURL(blob), anchor = document.createElement('a')
    anchor.href = url; anchor.download = `pocket-fishing-${chosen.id}.png`; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch { shareError.value = copy('Could not create this card. Please retry.', '分享卡生成失败，请重试。') }
  finally { shareBusy.value = false }
}
void loadCatalog()
watch(() => user.userInfo?.id, () => { shareError.value = ''; void loadPersonal() }, { immediate: true })
onBeforeUnmount(() => { ++catalogGeneration; ++personalGeneration })
</script>
<template>
  <section class="field-guide" aria-labelledby="field-guide-title">
    <header class="guide-heading"><div><span class="kicker">POCKET FISHING / FIELD NOTES</span><h2 id="field-guide-title">{{ copy('Every catch has a story.', '每一次收获，都值得收藏。') }}</h2><p>{{ copy('Three waters. Twenty-four discoveries. Fish on your watch, keep your collection here.', '探索三片水域，发现 24 种鱼。在手表上钓鱼，在这里收藏。') }}</p></div><div class="collection-number"><strong>{{ user.userInfo && !personalError && !personalLoading ? String(count).padStart(2, '0') : '—' }}</strong><span>/ {{ fish.length || 24 }}<br>{{ copy('discovered', '已发现') }}</span></div></header>
    <div class="account-note">
      <template v-if="!user.userInfo"><p>{{ copy('Browse the field guide, or sign in to see your own fish cards.', '先逛逛图鉴，登录后查看属于你的鱼卡。') }}</p><button @click="redirectToSsoLogin('store')">{{ copy('Sign in to my collection', '登录查看我的收藏') }} ↗</button></template>
      <p v-else-if="personalLoading" role="status">{{ copy('Opening your collection…', '正在打开你的收藏…') }}</p>
      <template v-else-if="personalError"><p role="alert">{{ personalError }}</p><button @click="loadPersonal">{{ copy('Retry', '重试') }}</button></template>
      <template v-else><p>{{ linked ? copy('Your collection is private. Reopen the game while connected to sync your latest catches.', '收藏仅自己可见。手表联网后重新打开游戏，同步最新收获。') : copy('Link Pocket Fishing on your watch to bring your catches here.', '绑定手表上的 Pocket Fishing，把收获带到这里。') }}</p><router-link v-if="!linked" :to="link">{{ copy('Link my watch', '绑定我的手表') }} ↗</router-link><button v-else @click="loadPersonal">{{ copy('Refresh collection', '刷新收藏') }} ↻</button></template>
    </div>
    <div class="habitat-stamps" v-if="fish.length"><div v-for="water in waters" :key="water" :class="{ complete: waterCount(water) === waterTotal(water) && waterTotal(water) > 0 }"><span aria-hidden="true">{{ waterCount(water) === waterTotal(water) ? '✦' : '◇' }}</span><strong>{{ waterName(water) }}</strong><small>{{ waterCount(water) }} / {{ waterTotal(water) }} · {{ waterCount(water) === waterTotal(water) ? copy('Complete', '已集齐') : copy('Explorer', '探索中') }}</small></div><div class="master-stamp" :class="{ complete: count === 24 }"><span aria-hidden="true">✺</span><strong>{{ copy('Master collector', '全图鉴收藏家') }}</strong><small>{{ count === 24 ? copy('All waters complete', '已点亮全部鱼卡') : copy('Discover all 24 fish', '发现全部 24 种鱼') }}</small></div></div>
    <div class="guide-toolbar"><div class="water-tabs" :aria-label="copy('Filter by water', '按水域筛选')"><button :aria-pressed="habitat === 'all'" @click="habitat = 'all'">{{ copy('All waters', '全部水域') }}</button><button v-for="water in waters" :key="water" :aria-pressed="habitat === water" @click="habitat = water">{{ waterName(water) }}</button></div><label v-if="user.userInfo"><input type="checkbox" v-model="mine"> {{ copy('Collected only', '只看已收集') }}</label></div>
    <p v-if="loading" role="status">{{ copy('Loading the field guide…', '正在加载图鉴…') }}</p><div v-else-if="error" role="alert"><p>{{ error }}</p><button @click="loadCatalog">{{ copy('Retry', '重试') }}</button></div>
    <div v-else class="fish-grid"><button v-for="f in filtered" :key="f.id" class="fish-card" :class="{ discovered: caught(f.id), legendary: f.rarity === 'legendary' }" @click="open(f)"><div class="card-top"><span>No. {{ String(f.id + 1).padStart(3, '0') }}</span><span>{{ rarityName(f.rarity) }}</span></div><FishPhoto :fish="f" :silhouette="!!user.userInfo && !caught(f.id)"/><div class="card-title"><h3>{{ title(f) }}</h3><span v-if="caught(f.id)" aria-label="已收集">✦</span></div><div class="card-bottom"><span>{{ waterName(f.habitat) }}</span><strong>{{ caught(f.id) ? `${((byId.get(f.id)?.bestMm ?? 0) / 10).toFixed(1)} cm` : copy('Waiting to be discovered', '等待发现') }}</strong></div></button></div>
    <p v-if="!loading && !error && !filtered.length">{{ copy('No fish here yet. Try another water or explore the full guide.', '这里还没有鱼卡，试试其他水域，或取消「只看已收集」。') }}</p>
    <p class="guide-footnote">{{ copy('Unlock a card with your first catch. Further catches improve your records. Historical saves keep their discoveries without inventing a catch date.', '第一次钓到即可点亮鱼卡，重复捕获会更新次数与尺寸纪录。旧存档保留收藏，不补造捕获日期。') }}</p>
    <p class="photo-credits"><a href="/images/pocket-fishing/credits.html" target="_blank" rel="noopener">{{ copy('Photo sources & licenses', '照片来源与许可') }} ↗</a></p>
    <dialog ref="dialog" class="fish-dialog" @cancel.prevent="close" @click="($event.target === dialog) && close()">
      <template v-if="current"><button class="close" @click="close" :aria-label="copy('Close', '关闭')">×</button><span class="kicker">{{ waterName(current.habitat) }} / {{ rarityName(current.rarity) }}</span><div ref="illustration"><FishPhoto :fish="current" :silhouette="!!user.userInfo && !caught(current.id)"/></div><h2>{{ title(current) }}</h2><p class="scientific-name">{{ fishPhoto(current.id)?.scientificName }}</p><p v-if="description" class="fish-description">{{ zh ? description.zh : description.en }}</p><a v-if="description" class="description-source" :href="description.source" target="_blank" rel="noopener">{{ copy('Species reference', '物种资料') }} ↗</a><p>{{ copy('In the game, find this fish in', '游戏钓场：') }} {{ waterName(current.habitat) }}{{ copy('.', '。') }}</p><dl v-if="record?.count"><div><dt>{{ copy('Caught', '捕获次数') }}</dt><dd>{{ record.count }}</dd></div><div><dt>{{ copy('Personal best', '最大尺寸') }}</dt><dd>{{ (record.bestMm / 10).toFixed(1) }} cm</dd></div><div><dt>{{ copy('First catch', '首次捕获') }}</dt><dd>{{ date(record) }}</dd></div></dl><p v-else>{{ copy('Catch it on your watch to unlock your personal card.', '在手表上钓到它，即可点亮你的专属鱼卡。') }}</p><button v-if="record?.count" class="download" :disabled="shareBusy" @click="downloadCard">{{ shareBusy ? copy('Creating…', '生成中…') : copy('Download share card', '下载分享卡') }} ↓</button><small v-if="fishPhoto(current.id)" class="photo-credits">{{ copy('Photo', '摄影') }}: {{ fishPhoto(current.id)?.author }} · <a :href="fishPhoto(current.id)?.sourceUrl" target="_blank" rel="noopener">{{ copy('Source', '原图') }}</a> · <a :href="fishPhoto(current.id)?.licenseUrl" target="_blank" rel="noopener">{{ fishPhoto(current.id)?.license }}</a><br>{{ copy('Cropped and background removed; original fish pixels retained.', '裁切并去除背景，保留原始鱼体像素。') }}</small><p v-if="shareError" role="alert">{{ shareError }}</p><small v-if="record?.count">{{ copy('Includes this fish’s catch count, size and date. Share only when you choose.', '图片包含这张鱼卡的次数、尺寸和日期，由你自行选择是否分享。') }}</small></template>
    </dialog>
  </section>
</template>
<style scoped>
.photo-credits{font-size:11px;line-height:1.7;overflow-wrap:anywhere}.photo-credits a{color:inherit;text-underline-offset:3px}.scientific-name{font-style:italic}.fish-description{font-size:14px!important;line-height:1.85!important}.description-source{font-size:11px;color:#667665;text-underline-offset:3px}

.field-guide{margin-top:64px;padding:40px;background:#f5f1e6;border:1px solid #d6dacb;border-radius:4px;color:#234a40}.guide-heading{display:flex;justify-content:space-between;gap:24px;align-items:center}.kicker{font-size:10px;font-weight:700;letter-spacing:2px}.guide-heading h2{font-family:Georgia,'Songti SC',serif;font-size:clamp(26px,3vw,38px);font-weight:500;line-height:1.3;margin:18px 0 12px}.guide-heading p,.account-note p,.guide-footnote{font-size:13px;color:#667665;line-height:1.8}.collection-number{display:flex;align-items:center;gap:12px;flex-shrink:0}.collection-number strong{font:72px Georgia,serif}.collection-number span{font-size:12px;line-height:1.8;color:#667665}.account-note{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:17px 0;border-block:1px solid #d5d9cb;margin:28px 0}.account-note p{margin:0}.account-note a,.account-note button{white-space:nowrap;font-size:12px;color:#234a40;text-underline-offset:4px}.account-note button{border:0;background:transparent;text-decoration:underline;padding:8px 0}.habitat-stamps{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:24px 0 30px}.habitat-stamps>div{display:grid;grid-template-columns:30px 1fr;gap:3px 8px;padding:14px 10px;border:1px dashed #bac5b5;color:#6f7f6d}.habitat-stamps span{grid-row:span 2;font-size:27px;align-self:center}.habitat-stamps strong{font-size:13px}.habitat-stamps small{font-size:10px}.habitat-stamps .complete{border:1px solid #779c80;background:#e6ecdc;color:#315a39}.guide-toolbar{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:24px}.water-tabs{display:flex;gap:5px;flex-wrap:wrap}.water-tabs button{padding:9px 14px;background:transparent;border:1px solid transparent;border-radius:30px;color:#63775f;font-size:12px}.water-tabs button[aria-pressed=true]{background:#234a40;color:#fff}.guide-toolbar label{font-size:12px;white-space:nowrap;display:flex;gap:5px;align-items:center}.fish-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}.fish-card{text-align:left;border:1px solid #d8dccd;background:#faf8ef;padding:16px;border-radius:3px;color:inherit;transition:transform .18s,box-shadow .18s;min-width:0;font:inherit}.fish-card:hover{transform:translateY(-3px);box-shadow:0 8px 22px #294a4010}.fish-card.discovered{border-color:#8da48b}.fish-card.legendary.discovered{border-color:#bba66b;background:#faf5e4}.card-top,.card-bottom,.card-title{display:flex;align-items:center;justify-content:space-between;gap:8px}.card-top{font:10px monospace;color:#7b8a75}.card-top span:last-child{font-family:inherit}.card-title h3{font:500 20px Georgia,'Songti SC',serif;margin:4px 0 15px}.card-title>span{color:#739265}.card-bottom{border-top:1px solid #dfe2d5;padding-top:12px;font-size:10px;color:#798571}.card-bottom strong{font-weight:400}.guide-footnote{margin:22px 0 0;font-size:11px}.fish-dialog{box-sizing:border-box;width:min(460px,calc(100vw - 32px));max-height:90vh;overflow:auto;border:1px solid #bbc7b2;background:#f5f1e6;padding:32px;color:#234a40;border-radius:6px}.fish-dialog::backdrop{background:#132e28a8}.fish-dialog .close{padding:0;width:32px;height:32px;display:grid;place-items:center;position:absolute;right:12px;top:8px;border:0;background:none;font-size:28px;color:#234a40}.fish-dialog h2{font:32px Georgia,'Songti SC',serif;margin:0 0 16px}.fish-dialog p{font-size:13px;line-height:1.8}.fish-dialog dl>div{display:flex;justify-content:space-between;gap:16px;padding:12px 0;border-bottom:1px solid #d5d9cb;font-size:13px}.fish-dialog dd{margin:0}.download{background:#234a40;color:#fff;border:0;padding:14px 20px;margin:22px 0 12px;width:100%;border-radius:4px;font:inherit}.fish-dialog small{display:block;font-size:11px;line-height:1.8;color:#667665}button{cursor:pointer}button:disabled{opacity:.6;cursor:wait}button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid #bf974d;outline-offset:4px}@media(max-width:900px){.field-guide{padding:24px}.habitat-stamps{grid-template-columns:repeat(2,1fr)}.fish-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:500px){.field-guide{padding:18px;margin-top:40px}.guide-heading{align-items:flex-start}.guide-heading h2{font-size:27px}.collection-number strong{font-size:44px}.collection-number{gap:5px}.collection-number span{font-size:10px}.account-note{align-items:flex-start;flex-direction:column}.guide-toolbar{align-items:flex-start;flex-direction:column}.fish-grid{gap:9px}.fish-card{padding:11px}.card-title h3{font-size:17px}.card-top{font-size:9px}.card-bottom{font-size:9px;flex-wrap:wrap}.guide-heading p{font-size:12px}}@media(prefers-reduced-motion:reduce){.fish-card{transition:none}.fish-card:hover{transform:none}}
</style>
