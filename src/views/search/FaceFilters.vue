<script setup lang="ts">
import { computed } from 'vue'
import type { ProductTagTreeNode } from '@/api/product'
import type { Price } from '@/utils/discovery'
import { useI18n } from '@/i18n'
import StoreIcon from '@/components/storefront/StoreIcon.vue'

export interface Filters { category: string; price: Price; fresh: boolean; sort: string }
const props = defineProps<{ value: Filters; device?: string; groups: ProductTagTreeNode[]; personal: boolean }>()
const emit = defineEmits<{ update:[value:Filters]; choose:[] }>()
const { t, locale } = useI18n()
const styles = computed(() => props.groups.find(group => group.slug === 'display-type')?.children || [])
const colors = computed(() => props.groups.find(group => group.slug === 'color')?.children || [])
const swatches: Record<string,string> = { black:'#22252a',white:'#fff',blue:'#446da8',green:'#477b65',red:'#c65c53',purple:'#b5a3d6',pink:'#e492b4',orange:'#ecac53' }
const prices = ['any','free','paid','under3','from3'] as const
const label = (item: { name:string; nameZh?:string|null }) => locale.value === 'zh' ? item.nameZh || item.name : item.name
function patch(changes: Partial<Filters>) {
  const value = { ...props.value, ...changes }
  if (value.category.startsWith('tag:') && value.sort === 'rating') value.sort = 'popular'
  emit('update', value)
}
function chooseTag(slug:string) {
  const category = 'tag:' + slug
  patch({category: category === props.value.category ? 'whole' : category})
}
</script>
<template>
  <div class="controls">
    <h4>{{ t('shopUI.device') }}</h4>
    <button class="choice" @click="emit('choose')"><StoreIcon name="watch" :size="18"/>{{ device || t('device.select') }}<StoreIcon name="down" :size="16"/></button>
    <template v-if="!personal">
      <h4 data-part="style">{{ t('shopUI.style') }}</h4>
      <div class="chips">
        <button :aria-pressed="value.category === 'whole'" @click="patch({category:'whole'})">{{ t('shopUI.all') }}</button>
        <button v-for="item in styles" :key="item.slug" :aria-pressed="value.category === 'tag:'+item.slug" @click="chooseTag(item.slug)">{{ label(item) }}</button>
      </div>
      <h4 data-part="color">{{ t('shopUI.color') }}</h4>
      <div class="swatches">
        <button v-for="item in colors" :key="item.slug" :title="label(item)" :aria-label="label(item)"
          :aria-pressed="value.category === 'tag:'+item.slug" @click="chooseTag(item.slug)">
          <span :style="{ background:swatches[item.slug], color:item.slug === 'white' ? '#111':'white' }">
            <StoreIcon v-if="value.category==='tag:'+item.slug" name="check" :size="15"/>
          </span>
        </button>
      </div>
      <small>{{ t('shopUI.switch') }}</small>
    </template>
    <h4 data-part="price">{{ t('shopUI.price') }}</h4>
    <div class="chips prices">
      <button v-for="key in prices" :key="key" :aria-pressed="key===value.price" @click="patch({price:key})">
        {{ t(key === 'any' ? 'shopUI.any' : 'discover.'+key) }}
      </button>
    </div>
    <button v-if="!personal" class="hide" role="switch" :aria-checked="value.fresh" @click="patch({fresh:!value.fresh})">{{ t('discover.fresh') }}<i /></button>
    <label v-if="!personal && !value.category.startsWith('tag:')" class="sort">{{ t('category.sort') }}
      <select :value="value.sort" @change="patch({sort:($event.target as HTMLSelectElement).value})">
        <option value="popular">{{ t('home.catalogPopular') }}</option>
        <option value="newest">{{ t('shopUI.new') }}</option>
        <option value="rating">{{ t('category.sortTopRated') }}</option>
      </select>
    </label>
  </div>
</template>
<style scoped>
.controls{color:#181c1b;font:15px "Helvetica Neue",Arial,sans-serif}
h4{font-size:15px;margin:22px 0 10px;font-weight:600}
button,.choice,.sort,select{font:500 14px/1.2 "Helvetica Neue",Arial,sans-serif;color:inherit;background:none;padding:0;border:0}
button,.sort,.choice{display:flex;align-items:center;gap:8px;min-height:44px}
.choice,.sort{justify-content:space-between;width:100%}
.choice{padding:6px 13px;border-radius:14px;border:1px solid #dfe2e0;justify-content:flex-start}
.choice svg:last-child{margin-left:auto}
.chips,.swatches{display:flex;gap:8px;flex-wrap:wrap}
.chips button{display:inline-flex;justify-content:center;align-items:center;text-align:center;line-height:1.2;font-size:14px;min-height:39px;padding:9px 14px 7px;border-radius:30px;border:1px solid #dfe2e0}
.chips button[aria-pressed=true]{background:#1d2522;border-color:#1d2522;color:white}
.swatches{justify-content:space-between;gap:0}
.swatches button{justify-content:center;flex:1}
.swatches span{border-radius:50%;width:29px;height:29px;display:grid;place-items:center;box-shadow:inset 0 0 0 1px #0001}
.swatches [aria-pressed=true] span{outline:1.5px solid #293c37;outline-offset:3px}
small{display:block;color:#717674;font-size:12px;margin-top:6px}
.hide{margin-top:14px;width:100%;justify-content:space-between;text-align:left}
.hide i{width:40px;height:24px;background:#e3e5e4;border-radius:15px;padding:3px;box-sizing:border-box;flex:none}
.hide i:before{content:'';display:block;background:white;border-radius:50%;width:18px;height:18px;box-shadow:0 1px 3px #0002}
.hide[aria-checked=true] i{background:#006d53}
.hide[aria-checked=true] i:before{margin-left:auto}
.sort select{font-size:14px;max-width:65%}
@media(min-width:851px){.chips,.swatches{display:grid;grid-template-columns:1fr 1fr}.swatches{grid-template-columns:repeat(4,1fr)}.chips button{padding:9px 4px 7px}}
@media(max-width:365px){.swatches{display:grid;grid-template-columns:repeat(4,1fr)}}
@media(max-width:850px){.prices{gap:6px}.prices button{padding-inline:9px;flex-grow:1;font-size:13px}}
@media(max-width:374px){.prices button{padding-inline:6px}}
</style>
