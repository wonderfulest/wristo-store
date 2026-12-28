import { trackConversion } from '@/utils/studioConversion'
import { createRouter, createWebHistory } from 'vue-router'
import routes from './routes'
import { useUserStore } from '@/store/user'
import { getRouteLocaleParam, useLocaleStore } from '@/store/locale'
import { createPageGuard } from '@/utils/guards'
import { isSsoCallback, redirectToSsoLogin } from '@/utils/ssoRedirect'

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, _, savedPosition) {
    // Scroll to top when navigating to a new route
    if (savedPosition) {
      return savedPosition
    } else if (to.hash) {
      return {
        el: to.hash,
        top: 24,
        behavior: 'smooth'
      }
    } else {
      return { top: 0 }
    }
  }
})

// Global navigation guard
const pageGuard = createPageGuard()

// Route guards
router.beforeEach((to, from, next) => {
  if (/\/upgrade$/.test(to.path) && to.hash) {
    sessionStorage.removeItem('upgrade:token')
    if (/^#[a-f0-9-]{36}$/.test(to.hash)) sessionStorage.setItem('upgrade:token', to.hash.slice(1))
    next({ path: to.path, replace: true })
    return
  }
  if (/\/g\/b$/.test(to.path) && to.hash) {
    sessionStorage.removeItem('game:ticket')
    const match = /^#q=([A-Za-z0-9_-]{22})$/.exec(to.hash)
    if (match) sessionStorage.setItem('game:ticket', match[1])
    next({ path: to.path, hash: '', replace: true })
    return
  }
  // One-time QR credentials stay in this tab, never in analytics or SSO URLs.
  if (/\/games\/step-land\/link$/.test(to.path) && to.hash) {
    const ticket = new URLSearchParams(to.hash.slice(1)).get('q')
    if (ticket && /^[a-f0-9]{64}$/.test(ticket)) sessionStorage.setItem('step-land:ticket', ticket)
    next({ path: to.path, query: to.query, hash: '', replace: true })
    return
  }
  // Handle page title and meta tags
  pageGuard(to, from, async () => {
    // Handle authentication
    const userStore = useUserStore()
    // Refresh server-owned rights on navigation, including restored legacy sessions.
    const returningFromLogin = isSsoCallback(from.path) && from.meta.storeProfileReady === true
    if (!isSsoCallback(to.path) && !returningFromLogin && userStore.token && userStore.userInfo) {
      const token = userStore.token
      const current = userStore.userInfo
      const refreshed = await userStore.getUserInfo()
      if (!refreshed && userStore.token === token && userStore.userInfo === current) current.premium = null
    }
    const localeStore = useLocaleStore()
    const routeLang = Array.isArray(to.params.lang) ? to.params.lang[0] : to.params.lang
    const normalizedRouteLang = getRouteLocaleParam(routeLang)
    if (normalizedRouteLang && normalizedRouteLang !== localeStore.currentLocale) {
      localeStore.setLocale(normalizedRouteLang)
    }
    localeStore.syncDocumentLang()

    const requiresAuth = to.matched.some(record => record.meta.requiresAuth)
    const requiresAdmin = to.matched.some(record => record.meta.requiresAdmin)

    if (requiresAuth && (!userStore.token || !userStore.userInfo)) {
      redirectToSsoLogin('store', 0, { returnPath: to.fullPath })
      next(false)
      return
    }

    if (requiresAdmin) {
      const isAdmin = userStore.userInfo?.roles?.some(role => role.roleCode === 'ROLE_ADMIN') === true
      if (!isAdmin) {
        next(normalizedRouteLang ? `/${normalizedRouteLang}` : '/')
        return
      }
    }
    
    next()
  })
})

// GA page view tracking
router.afterEach((to, _from, failure) => {
  if (isSsoCallback(to.path)) return
  if (/\/games\/step-land\/link$/.test(to.path)) return
  if (/\/utilities\/link$/.test(to.path) && 'q' in to.query) return
  if (failure || (window as any).wristoPrivateSetup) return
  trackConversion('website_visit', useUserStore().token || '')
  const gtag = (window as any).gtag
  if (!gtag) return
  const url = new URL(to.path, window.location.origin)
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'gclid']) {
    const value = to.query[key]
    if (typeof value === 'string') url.searchParams.set(key, value)
  }
  gtag('set', { page_location: url.href })
  gtag('event', 'page_view', { page_path: to.path, page_title: document.title })
})


export default router
