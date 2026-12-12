<template>
  <div class="layout-root" :class="{ discovery }">
    <StoreNavigation v-if="discovery" />
    <Header v-else />
    <main
      class="layout-main"
      :class="{ 'layout-main--content-sized': contentSizedMain }"
    >
      <slot />
    </main>
    <FloatingActions v-if="!discovery"
      always-visible
      :show-page-actions="showFloatingActions"
    />
    <Footer />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import StoreNavigation from './storefront/StoreNavigation.vue'
import Header from './Header.vue'
import Footer from './Footer.vue'
import FloatingActions from '@/components/FloatingActions/FloatingActions.vue'

const route = useRoute()

const discovery = computed(() => ['Explore', 'UserProfile'].includes(String(route.name).replace(/Localized$/, '')))
const showFloatingActions = computed(() => route.meta.showFloatingActions === true)
const contentSizedMain = computed(() => route.meta.contentSizedMain === true)
</script>

<style scoped>
.layout-root {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--color-canvas);
  width: 100%;
  min-width: 0;
  overflow-x: hidden;
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  scroll-padding-top: var(--header-height);
}
.layout-main {
  flex: 1;
  width: 100%;
  min-width: 0;
  min-height: 0;
  overflow-x: hidden;
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

.layout-main--content-sized {
  flex: 0 0 auto;
}

.discovery { background:white; color:#181c1b; font-family:"Helvetica Neue",Arial,sans-serif; }
@media(max-width:850px){.discovery{padding-bottom:calc(72px + env(safe-area-inset-bottom))}}
</style> 
