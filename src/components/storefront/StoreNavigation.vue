<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/i18n'
import { addLocaleToPath } from '@/store/locale'
import { isCartEnabled } from '@/config/features'
import { useCartStore } from '@/store/cart'
import { useUserStore } from '@/store/user'
import StoreIcon from './StoreIcon.vue'
import HomeCategoryDialog from '@/views/home/components/HomeCategoryDialog.vue'
const { t, locale } = useI18n()
const path = (url: string) => addLocaleToPath(url, locale.value)
const route = useRoute()
const cart = useCartStore()
const user = useUserStore()
const collections = ref(false)
const profile = computed(() => path('/user/profile'))
const explore = computed(() => path('/explore'))
const personal = computed(() => ({ path: explore.value, query: { view: 'personal' } }))
const saved = computed(() => ({ path: profile.value, query: { shelf: 'saved' } }))
const active = computed(() => route.path === profile.value ? (route.query.shelf === 'saved' ? 3 : 4) : route.query.view === 'personal' ? 1 : 0)
const items = computed(() => [
  { icon:'grid', label:t('shopUI.explore'), to:explore.value },
  { icon:'spark', label:t('discover.personal'), to:personal.value },
  { icon:'code', label:t('shopUI.activate'), to:path('/code') },
  { icon:'heart', label:t('library.saved'), to:saved.value },
  { icon:'user', label:t('nav.account'), to:profile.value },
] as const)
</script>
<template>
  <header class="shop-header">
    <div class="inner">
      <RouterLink :to="path('/')" class="logo"><img src="/logo.svg" alt="" />wristo</RouterLink>
      <div class="links">
        <RouterLink :class="{ selected:active===0 }" :to="explore">{{ t('shopUI.explore') }}</RouterLink>
        <RouterLink :class="{ selected:active===1 }" :to="personal">{{ t('discover.personal') }}</RouterLink>
        <button @click="collections=true">{{ t('shopUI.collections') }}</button>
        <RouterLink :to="path('/code')">{{ t('shopUI.activate') }}</RouterLink>
      </div>
      <RouterLink class="search" :to="path('/search')" :aria-label="t('nav.search')"><StoreIcon name="search"/><span>{{ t('nav.search') }}</span></RouterLink>
      <RouterLink class="desktop" :to="saved" :aria-label="t('library.saved')"><StoreIcon name="heart"/></RouterLink>
      <RouterLink v-if="isCartEnabled" class="bag" :to="path('/user/cart')" :aria-label="t('cart.headerAria')">
        <StoreIcon name="bag"/><sup v-if="cart.count">{{ cart.count }}</sup>
      </RouterLink>
      <RouterLink class="desktop avatar" :to="profile" :aria-label="t('nav.account')">
        <img v-if="user.userInfo?.avatar" :src="user.userInfo.avatar" alt="" /><StoreIcon v-else name="user"/>
      </RouterLink>
    </div>
    <HomeCategoryDialog v-model="collections"/>
  </header>
  <nav :aria-label="t('nav.menu')">
    <RouterLink v-for="(item,index) in items" :key="item.icon" :to="item.to" :aria-current="active===index ? 'page' : 'false'">
      <StoreIcon :name="item.icon"/>{{ item.label }}
    </RouterLink>
  </nav>
</template>
<style scoped>
.shop-header{border-bottom:1px solid #e7e8e6;background:white}
.inner,.links,a,button{display:flex;align-items:center;gap:22px}
.inner{max-width:1284px;width:92%;margin:auto;min-height:80px}
a,button{color:inherit;font-size:15px;font-weight:500;text-decoration:none;padding:0;border:none;background:none;min-height:44px;justify-content:center}
.logo{gap:3px;font-size:30px;font-weight:800;letter-spacing:-1.5px}
.logo img{width:32px}
.links{margin-left:3vw;flex-wrap:wrap;gap:0 28px}
.selected,a:hover,button:hover,nav a[aria-current=page]{color:#006d53;font-weight:650}
.search{margin-left:auto;gap:10px;background:#f4f5f4;border-radius:28px;min-width:160px;justify-content:flex-start;padding:0 18px;color:#555f59}
.avatar{width:38px;height:38px;min-height:38px;background:#dceae4;border-radius:50%;overflow:hidden}
.avatar img{width:100%;height:100%;object-fit:cover}
.bag{position:relative}
sup{position:absolute;top:0;right:-8px;background:#006d53;border-radius:20px;padding:2px 5px;color:white;font-size:11px}
nav{display:none}
@media(max-width:850px){
  .inner{width:auto;min-height:60px;padding:0 10px 0 19px;gap:0}
  .logo{font-size:25px}.logo img{width:27px}
  .links,.desktop,.search span{display:none}
  .search,.bag{padding:0;background:none;min-width:44px;justify-content:center;color:inherit}
  sup{right:1px}
  nav{display:grid;grid-template-columns:repeat(5,1fr);position:fixed;bottom:0;left:0;right:0;z-index:100;background:white;border-top:1px solid #e7e8e6;padding:8px 4px calc(12px + env(safe-area-inset-bottom))}
  nav a{font-size:11px;color:#666e6a;flex-direction:column;gap:5px;min-height:50px;overflow-wrap:anywhere;text-align:center}
}
</style>
