import collections from '@/content/collections.json'
import blogPages from '@/content/blog/pages.json'
import type { RouteLocationGeneric, RouteRecordRaw } from 'vue-router'
import { SUPPORTED_LOCALES } from '@/store/locale'
import { isCartEnabled } from '@/config/features'

const langPattern = SUPPORTED_LOCALES.join('|')

const redirectLegacyProductDetail = (to: RouteLocationGeneric) => {
  const routeLang = Array.isArray(to.params.lang) ? to.params.lang[0] : to.params.lang
  const routeId = Array.isArray(to.params.id) ? to.params.id[0] : to.params.id
  const lang = typeof routeLang === 'string' ? `/${encodeURIComponent(routeLang)}` : ''
  return {
    path: `${lang}/app/${encodeURIComponent(String(routeId))}`,
    query: to.query,
    hash: to.hash,
  }
}

const redirectLegacyPremium = (to: RouteLocationGeneric) => {
  const routeLang = Array.isArray(to.params.lang) ? to.params.lang[0] : to.params.lang
  const lang = typeof routeLang === 'string' ? `/${encodeURIComponent(routeLang)}` : ''
  return {
    path: `${lang}/membership`,
    query: to.query,
    hash: to.hash,
  }
}

const baseRoutes: RouteRecordRaw[] = [
  { path: '/review', name: 'ReviewCopy', component: () => import('@/views/review-copy/ReviewCopy.vue'), meta: { title: '评价文案工具 | Wristo', noindex: true } },
  { path: '/looks/:id', name: 'SharedLook', component: () => import('@/views/looks/SharedLookView.vue'), meta: { title: 'Looks | Wristo', description: 'Watch faces worn in everyday life.' } },
  { path: '/custom-watchface', name: 'CustomWatchface', component: () => import('@/views/custom/CustomWatchface.vue'), meta: { title: 'Custom Garmin Watch Face | Wristo', description: 'Your own Garmin watch face: installation package $9.90 or store publication $19.90.' } },
  { path: '/collections', name: 'CollectionIndex', component: () => import('@/views/collections/CuratedCollection.vue') },
  { path: '/collections/:slug(' + collections.map(c => c.slug).join('|') + ')', name: 'CuratedCollection', component: () => import('@/views/collections/CuratedCollection.vue') },
  { path: '/utilities/next-shot', name: 'NextShot', component: () => import('@/views/utilities/NextShotView.vue'), meta: { title: 'Next Shot | Wristo', description: 'Wedge distance practice, training history and repeatable retests for Garmin.' } },
  { path: '/utilities', name: 'Utilities', component: () => import('@/views/utilities/UtilityProductView.vue'), meta: { title: 'Daily Utilities | Wristo', description: 'Personalize Last Time, Quick Counter, Ready to Go, and QR Pocket for your Garmin watch.' } },
  { path: '/utilities/qr-pocket', name: 'QrPocketUpload', component: () => import('@/views/utilities/QrUploadView.vue'), meta: { title: 'QR Pocket | Wristo' } },
  { path: '/utilities/:appKey', name: 'UtilityProduct', component: () => import('@/views/utilities/UtilityProductView.vue'), meta: {} },
  { path: '/utilities/link', name: 'UtilityLink', component: () => import('@/views/utilities/UtilityLinkView.vue'), meta: { title: 'Link Your Watch App | Wristo', noindex: true } },
  { path: '/games/step-land/link', name: 'StepLandLink', component: () => import('@/views/games/step-land/StepLandLink.vue'), meta: { noindex: true, title: 'Link Step Land | Wristo' } },
  { path: '/games/step-land', name: 'StepLand', component: () => import('@/views/games/step-land/StepLandView.vue'), meta: { title: 'Step Land · 步落 | Wristo' } },
  { path: '/g/b', name: 'GameScan', component: () => import('@/views/games/GameScan.vue'), meta: { noindex: true, title: 'Link Game | Wristo' } },
  { path: '/games/link', name: 'GameLink', component: () => import('@/views/games/GameLinkView.vue') },
  { path: '/games', name: 'Games', component: () => import('@/views/games/GamesView.vue') },
  { path: '/games/:gameKey', name: 'GameDetail', component: () => import('@/views/games/GamesView.vue') },
  {
    path: '/explore/tag/:slug/:sort(popular|latest)?',
    name: 'TagExplore',
    component: () => import('@/views/search/TagExploreView.vue'),
    meta: { showFloatingActions: true }
  },
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/home/Home.vue'),
    meta: {
      showFloatingActions: true
    }
  },
  {
    path: '/home-legacy',
    name: 'HomeLegacy',
    component: () => import('@/views/home/HomeLegacy.vue'),
    meta: {
      showFloatingActions: true,
      noindex: true,
    }
  },
  {
    path: '/explore',
    name: 'Explore',
    component: () => import('@/views/search/Explore.vue')
  },
  {
    path: '/search',
    name: 'Search',
    component: () => import('@/views/search/SearchView.vue'),
    meta: {
      showFloatingActions: true
    }
  },
  {
    path: '/brands',
    name: 'Brands',
    component: () => import('@/views/brands/Brands.vue')
  },
  {
    path: '/brands/:identifier',
    name: 'MerchantDetail',
    component: () => import('@/views/brands/MerchantDetail.vue')
  },
  {
    path: '/auth/callback',
    name: 'auth-callback',
    component: () => import('@/views/AuthCallback.vue')
  },
  {
    path: '/app',
    name: 'AppDownload',
    meta: { ownsDownloadPrompt: true },
    component: () => import('@/components/AppReferral.vue')
  },
  {
    path: '/app/:id',
    name: 'product-detail',
    component: () => import('@/views/products/ProductDetail.vue')
  },
  {
    path: '/product/:id',
    redirect: redirectLegacyProductDetail,
  },
  {
    path: '/garmin-store',
    name: 'GarminStoreBridge',
    component: () => import('@/views/GarminStoreBridge.vue')
  },
  {
    path: '/bundle/:id',
    name: 'bundle-detail',
    component: () => import('@/views/products/BundleDetail.vue')
  },
  { 
    path: '/code', 
    name: 'CodeInput', 
    meta: { ownsDownloadPrompt: true },
    component: () => import('@/views/shop/CodeInput.vue') 
  },
  {
    path: '/membership',
    name: 'Membership',
    component: () => import('@/views/shop/PurchaseOptions.vue'),
  },
  {
    path: '/premium',
    name: 'PremiumLegacy',
    redirect: redirectLegacyPremium,
  },
  {
    path: '/subscription',
    name: 'SubscriptionLegacy',
    redirect: redirectLegacyPremium,
  },
  {
    path: '/upgrade',
    name: 'BundleUpgrade',
    component: () => import('@/views/shop/BundleUpgrade.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/purchase-options',
    name: 'PurchaseOptions',
    component: () => import('@/views/shop/PurchaseOptions.vue'),
  },
  {
    path: '/checkout',
    name: 'Checkout',
    component: () => import('@/views/shop/Checkout.vue')
  },
  {
    path: '/checkout-subscription',
    name: 'CheckoutSubscription',
    component: () => import('@/views/shop/CheckoutSubscription.vue')
  },
  {
    path: '/payment/success',
    name: 'Success',
    meta: { ownsDownloadPrompt: true },
    component: () => import('@/views/shop/Success.vue')
  },
  {
    path: '/auto-unlock',
    name: 'AutoUnlock',
    component: () => import('@/views/shop/AutoUnlock.vue')
  },
  {
    path: '/subscription-management',
    name: 'SubscriptionManagement',
    component: () => import('@/views/SubscriptionManagement.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/subscription-cancel',
    name: 'SubscriptionCancel',
    component: () => import('@/views/SubscriptionCancel.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/support',
    name: 'FAQGuides',
    component: () => import('@/views/blogs/BlogPost.vue'),
  },
  {
    path: `/:lang(${langPattern})/support`,
    name: 'FAQGuidesLang',
    component: () => import('@/views/blogs/SupportHome.vue'),
  },
  {
    path: '/support/checkout',
    name: 'CheckoutHelp',
    component: () => import('@/views/faq/CheckoutHelp.vue')
  },
  {
    path: `/:lang(${langPattern})/support/:slug`,
    name: 'FAQGuideLang',
    component: () => import('@/views/blogs/BlogPost.vue'),
  },
  {
    path: '/support/:slug',
    name: 'FAQGuide',
    component: () => import('@/views/blogs/BlogPost.vue'),
  },
 
  {
    path: '/contact',
    name: 'Contact',
    component: () => import('@/views/Contact.vue')
  },
  {
    path: '/activate',
    name: 'ActivatePurchase',
    meta: { ownsDownloadPrompt: true },
    component: () => import('@/views/shop/AlreadyPurchased.vue')
  },
  {
    path: '/already-purchased',
    name: 'AlreadyPurchased',
    redirect: '/activate'
  },
  {
    path: '/unlock',
    redirect: '/activate',
  },
  {
    path: '/purchases-history',
    name: 'PurchasesHistory',
    component: () => import('@/views/PurchasesHistory.vue')
  },
  {
    path: '/terms-and-conditions',
    name: 'TermsAndConditions',
    component: () => import('@/views/TermsAndConditions.vue')
  },
  {
    path: '/privacy-policy',
    name: 'PrivacyPolicy',
    component: () => import('@/views/PrivacyPolicy.vue')
  },
  {
    path: '/categories/:slug',
    name: 'CategoryDetail',
    component: () => import('@/views/products/Categories.vue'),
    meta: {
      showFloatingActions: true
    }
  },
  {
    path: '/newsletter',
    name: 'Newsletter',
    component: () => import('@/components/Newsletter.vue')
  },
  {
    path: '/top',
    name: 'TopApps',
    component: () => import('@/views/shop/TopApps.vue'),
    meta: {
      contentSizedMain: true
    }
  },
  {
    path: '/creators',
    name: 'Creators',
    component: () => import('@/views/Creators.vue')
  },
  {
    path: '/admin/share-images',
    name: 'AdminShareImages',
    component: () => import('@/views/admin/ShareImageManager.vue'),
    meta: {
      requiresAuth: true,
      requiresAdmin: true,
      title: 'Share Image Library | Wristo',
      description: 'Manage application share images.',
      noindex: true
    }
  },
  {
    path: '/daily',
    name: 'WristoDailyIntro',
    component: () => import('@/views/daily/WristoDailyIntro.vue'),
    meta: {
      title: 'Wristo Daily | Personalized Garmin Reminder Plans',
      description: 'Preview Wristo Daily reminder plans for easy runs, race week preparation, and sleep wind down routines.',
      noindex: true
    }
  },
  {
    path: '/daily/:dailySlug',
    name: 'WristoDailyTemplateIntro',
    component: () => import('@/views/daily/WristoDailyIntro.vue'),
    meta: {
      title: 'Wristo Daily | Personalized Garmin Reminder Plans',
      description: 'Preview Wristo Daily reminder plans for easy runs, race week preparation, and sleep wind down routines.',
      noindex: true
    }
  },
  {
    path: '/studio/membership',
    name: 'StudioMembership',
    component: () => import('@/views/StudioMembership.vue'),
    meta: {
      requiresAuth: true,
      title: 'Studio Membership | Wristo',
      description: 'Choose a Wristo Studio membership plan and pay securely on wristo.io.'
    }
  },
  {
    path: '/bundle-products',
    name: 'BundleProducts',
    component: () => import('@/views/products/BundledProducts.vue'),
    meta: {
      showFloatingActions: true
    }
  },
  {
    path: '/tokens',
    name: 'Tokens',
    component: () => import('@/features/tokens/views/Tokens.vue'),
    meta: { requiresAuth: false, title: 'Template Tokens | Wristo' },
  },
  { path: '/template-editor', redirect: to => ({ path: '/tokens', query: to.query, hash: to.hash }) },
  { path: '/tpl', redirect: to => ({ path: '/tokens', query: to.query, hash: to.hash }) },
  {
    path: '/user/garmin',
    name: 'GarminData',
    component: () => import('@/views/user-center/GarminData.vue'),
    meta: { requiresAuth: true, title: 'Garmin 数据' }
  },
  {
    path: '/user/profile',
    name: 'UserProfile',
    component: () => import('@/views/user-center/UserProfile.vue')
  },
  {
    path: '/user/activation-records',
    name: 'ActivationRecords',
    component: () => import('@/views/user-center/ActivationRecords.vue'),
    meta: { requiresAuth: true, title: 'Activation records' }
  },
  {
    path: '/user/purchase-records',
    name: 'PurchaseRecords',
    component: () => import('@/views/user-center/PurchaseRecords.vue')
  },
  {
    path: '/user/cart',
    name: 'CartListPage',
    component: () => import('@/views/user-center/CartListPage.vue'),
    beforeEnter: (to) => {
      if (isCartEnabled) return true
      const lang = Array.isArray(to.params.lang) ? to.params.lang[0] : to.params.lang
      return typeof lang === 'string' ? `/${lang}` : '/'
    }
  },
  /**
   * Email Settings
   */
  {
    path: '/email/preferences',
    name: 'EmailPreferences',
    component: () => import('@/views/email/EmailPreferences.vue')
  },
  {
    path: '/preferences',
    name: 'Preferences',
    component: () => import('@/views/email/EmailPreferences.vue')
  },
  {
    path: '/unsubscribe',
    name: 'Unsubscribe',
    component: () => import('@/views/email/Unsubscribe.vue')
  },
  {
    path: '/preferences/success',
    name: 'PreferencesSuccess',
    component: () => import('@/views/email/PreferencesSuccess.vue')
  },
  ...blogPages.map(page => ({
    path: page.path,
    name: 'StoreBlog-' + page.file,
    component: () => import('@/views/blogs/StoreBlog.vue'),
    props: { file: page.file },
  })),
  /**
   * Legacy Blog redirects
   */
  {
    path: '/:lang/blog/:slug',
    name: 'BlogPostLang',
    redirect: (to) => {
      const lang = Array.isArray(to.params.lang) ? to.params.lang[0] : to.params.lang
      const slug = Array.isArray(to.params.slug) ? to.params.slug[0] : to.params.slug
      const page = blogPages.find(item => item.path === `/blog/${slug}`)
      if (page) return page.path
      return `/${encodeURIComponent(String(lang))}/support/${encodeURIComponent(String(slug))}`
    }
  },
  {
    path: '/:lang/blog',
    name: 'BlogTreeLang',
    redirect: '/blog'
  },
  {
    path: '/blog/:slug',
    name: 'BlogPost',
    redirect: (to) => {
      const slug = Array.isArray(to.params.slug) ? to.params.slug[0] : to.params.slug
      return `/support/${encodeURIComponent(String(slug))}`
    }
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/NotFound.vue')
  },
]

function withLanguagePrefix(route: RouteRecordRaw): RouteRecordRaw | null {
  if (route.path === '/:pathMatch(.*)*' || route.path === '/review') return null
  if (route.path.startsWith('/:lang')) return null
  if (route.path === '/support' || route.path === '/support/:slug') return null
  if (route.path === '/unlock' || route.path.startsWith('/looks/')) return null
  if (route.path.startsWith('/blog')) return null

  const childPath = route.path === '/' ? '' : route.path.replace(/^\//, '')
  const localizedPath = childPath ? `/:lang(${langPattern})/${childPath}` : `/:lang(${langPattern})`
  const name = typeof route.name === 'string' ? `${route.name}Localized` : undefined

  return {
    ...route,
    path: localizedPath,
    name,
  }
}

const localizedRoutes = baseRoutes
  .map(withLanguagePrefix)
  .filter((route): route is RouteRecordRaw => Boolean(route))

const fallbackRoute = baseRoutes.find((route) => route.path === '/:pathMatch(.*)*')
const nonFallbackBaseRoutes = baseRoutes.filter((route) => route.path !== '/:pathMatch(.*)*')

const routes: RouteRecordRaw[] = [
  ...localizedRoutes,
  ...nonFallbackBaseRoutes,
  {
    path: `/:lang(${langPattern})/:pathMatch(.*)*`,
    name: 'NotFoundLocalized',
    component: () => import('@/views/NotFound.vue')
  },
  ...(fallbackRoute ? [fallbackRoute] : []),
]

export default routes
