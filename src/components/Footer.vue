<template>
  <footer class="footer" :class="{ compact }">
    <div class="storefront-container footer-container">
      <button v-if="compact" class="footer-toggle" :aria-expanded="expanded" aria-controls="footer-links" @click="expanded = !expanded">
        {{ t('footer.quickLinks') }} {{ expanded ? '−' : '+' }}
      </button>
      <div v-show="!compact || expanded" id="footer-links" class="footer-main" :class="{ 'footer-main--without-community': !showCommunity }">
        <div class="footer-brand-column">
          <a class="footer-brand" :href="localizedPath('/')" aria-label="Wristo">
            <img src="https://cdn.wristo.io/brands/wristo-logo/svg/wristo-mark.svg" alt="" width="36" height="36" />
            <span>Wristo<span class="brand-period">.</span></span>
          </a>
          <div v-if="downloads.hasLinks" class="footer-downloads">
            <h2>{{ t('appDownload.footerTitle') }}</h2>
            <AppDownloadLinks compact />
          </div>
        </div>
        <nav class="footer-links" :aria-label="t('footer.quickLinks')">
          <h2>{{ t('footer.quickLinks') }}</h2>
          <a href="/collections">{{ t('shopUI.collections') }}</a>
          <a :href="localizedPath('/terms-and-conditions')">{{ t('footer.termsOfUse') }}</a>
          <a :href="localizedPath('/privacy-policy')">{{ t('footer.privacy') }}</a>
          <a :href="localizedPath('/contact')">{{ t('footer.contact') }}</a>
        </nav>
        <section v-if="showCommunity" class="footer-community" aria-labelledby="footer-community-title">
          <h2 id="footer-community-title">{{ t('footer.community.join') }}</h2>
          <p class="footer-community-name">Wristo | Garmin Fans</p>
          <p class="footer-community-description">{{ t('footer.community.description') }}</p>
          <a class="footer-community-qr" href="/images/community/wristo-garmin-fans-whatsapp.png" target="_blank" rel="noopener noreferrer" :aria-label="t('footer.community.viewQr')">
            <img src="/images/community/wristo-garmin-fans-whatsapp.png" :alt="t('footer.community.qrAlt')" width="480" height="686" loading="lazy" />
          </a>
          <p class="footer-community-description">{{ t('footer.community.scan') }}</p>
        </section>
        <div class="footer-contact">
          <h2>{{ t('footer.contact') }}</h2>
          <a class="footer-email" href="mailto:support@wristo.io">support@wristo.io <span aria-hidden="true">↗</span></a>
          <address><span class="company-name">WuKong OÜ</span>Harju maakond, Tallinn, Kesklinna linnaosa,<br />Ahtri tn 12, 15551, Estonia</address>
        </div>
      </div>
      <div v-show="!compact || expanded" class="footer-bottom">
        <p class="footer-copyright">© {{ currentYear }} WuKong OÜ. {{ t('footer.rights') }}</p>
      </div>
      <slot />
    </div>
  </footer>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppDownloadLinks from '@/components/AppDownloadLinks.vue'
import { useCompanionAppsStore } from '@/store/companionApps'
import { useI18n } from '@/i18n'
import { addLocaleToPath, stripLocaleFromPath, useLocaleStore } from '@/store/locale'
defineProps<{ compact?: boolean }>()
const route = useRoute()
const expanded = ref(false)
watch(() => route.path, () => { expanded.value = false })
const isCodePage = computed(() => stripLocaleFromPath(route.path).replace(/\/$/, '') === '/code')
// Temporarily hide the WhatsApp section while keeping its content for later.
const communityEnabled = false
const showCommunity = computed(() => communityEnabled && !isCodePage.value)
const localeStore = useLocaleStore()
const { t } = useI18n()
const downloads = useCompanionAppsStore()
onMounted(() => { void downloads.load() })
const currentYear = new Date().getFullYear()
const localizedPath = (path: string) => addLocaleToPath(path, localeStore.currentLocale)
</script>

<style scoped>
.footer { position: relative; z-index: var(--layer-footer); background: #f4f5f1; color: var(--color-muted, #5e706d); border-top: 1px solid var(--color-line); padding: 44px 0 max(24px, env(safe-area-inset-bottom)); text-align: left; }
.footer-container { max-width: 1280px; }
.footer-main { display: grid; grid-template-columns: minmax(280px, 1.35fr) minmax(120px, .65fr) minmax(190px, 1fr) minmax(200px, 1.1fr); gap: 32px; padding-bottom: 32px; }
.footer-main--without-community { grid-template-columns: minmax(280px, 1.35fr) minmax(120px, .65fr) minmax(200px, 1.1fr); }
.footer-main > * { min-width: 0; }
.footer h2 { margin: 0 0 16px; color: var(--color-ink); font-size: 13px; line-height: 24px; font-weight: 600; }
.footer a { color: inherit; text-decoration: none; transition: color 160ms ease; }
.footer a:hover { color: var(--color-brand-strong); text-decoration: underline; text-underline-offset: 5px; }
.footer a:focus-visible { outline: 2px solid var(--color-brand); outline-offset: 4px; border-radius: 3px; }
.footer-brand { display: inline-flex; align-items: center; gap: 10px; color: var(--color-ink) !important; font-size: 30px; font-weight: 750; line-height: 1.4; }
.footer-brand:hover { text-decoration: none !important; }
.footer-brand img { display: block; width: 30px; height: 30px; }
.footer-downloads { margin-top: 18px; }
.footer-downloads h2 { margin-bottom: 10px; }
.footer-downloads :deep(.app-download-link) { min-width: 0; min-height: 44px; padding: 7px 10px; }
.footer-downloads :deep(.app-download-link strong) { font-size: 15px; }
.brand-period { color: var(--color-brand); }
.footer-links { display: flex; flex-direction: column; align-items: flex-start; }
.footer-links a { display: inline-flex; align-items: center; min-height: 44px; font-size: 13px; }
.footer-email { display: inline-flex; align-items: center; gap: 12px; min-height: 44px; font-size: 14px; color: var(--color-brand-strong) !important; overflow-wrap: anywhere; }
.footer-contact address { margin-top: 14px; font-style: normal; font-size: 12px; line-height: 1.8; }
.company-name { display: block; margin-bottom: 4px; color: var(--color-ink); font-weight: 600; }
.footer-community-name { margin: 0 0 5px; color: var(--color-ink); font-size: 14px; font-weight: 600; }
.footer-community-description { margin: 0; font-size: 12px; line-height: 1.7; }
.footer-community-qr { position: relative; display: block; width: 104px; height: 104px; margin: 14px 0 4px; overflow: hidden; border-radius: 8px; background: #fff; }
.footer-community-qr img { position: absolute; width: 312px; height: 445.9px; max-width: none; left: -104px; top: -169px; }
.footer-bottom { border-top: 1px solid #d8e0d9; padding-top: 18px; font-size: 12px; line-height: 1.8; }
.footer-copyright { margin: 0; }
@media (max-width: 1100px) {
  .footer-main { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 32px 40px; }
}
@media (max-width: 640px) {
  .footer { padding-top: 28px; }
  .footer-main { grid-template-columns: minmax(0, .85fr) minmax(0, 1.15fr); gap: 28px 20px; padding-bottom: 24px; }
  .footer-brand-column { grid-column: 1 / -1; }
  .footer-brand { font-size: 28px; }
  .footer h2 { margin-bottom: 12px; }
  .footer-email { font-size: 12px; gap: 5px; }
  .footer-community { grid-column: 1 / -1; grid-row: 3; border-top: 1px solid #d8e0d9; padding-top: 20px; }
}
@media (prefers-reduced-motion: reduce) { .footer a { transition: none; } }
.footer.compact { padding: 0 0 env(safe-area-inset-bottom); }
.footer-toggle { display: block; min-height: 44px; margin: auto; padding: 8px 16px; background: transparent; border: 0; color: inherit; cursor: pointer; font-size: 13px; line-height: 20px; }
.compact .footer-bottom { padding-bottom: 16px; }
</style>
