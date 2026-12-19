import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const readSource = (path) => readFile(new URL(path, import.meta.url), 'utf8')

test('desktop and mobile creation links open Studio without exposing membership actions', async () => {
  const source = await readSource('../src/components/Header.vue')
  assert.match(source, /class="nav-link nav-button" @click="openStudioCreate"/)
  assert.match(source, /class="mobile-nav-link mobile-nav-button" @click="openStudioCreate\(\); closeMobileMenu\(\)"/)
  assert.equal(source.match(/studioPromo\.nav/g)?.length, 2)
})

test('Resources hides the blog and links to games and localized help on desktop and mobile', async () => {
  const source = await readSource('../src/components/Header.vue')
  assert.equal(source.match(/t\('nav\.resources'\)/g)?.length, 2)
  assert.match(source, /command="games".*nav\.games/)
  assert.match(source, /<details class="mobile-resources">[^]*?localizedPath\('\/games'\).*nav\.games/)
  assert.equal(source.match(/nav\.games/g)?.length, 2)
  assert.doesNotMatch(source, /nav\.watchFaceGuides|\/blog|command="guides"/)
  assert.match(source, /command="help".*nav\.helpCenter/)
  assert.match(source, /:to="faqPath".*nav\.helpCenter/)
  assert.doesNotMatch(source, /<router-link\s+v-if="canShowBundleEntries"[^>]*:to="faqPath"/)
})

test('desktop and mobile membership actions remain gated by bundle access', async () => {
  const source = await readSource('../src/components/Header.vue')
  assert.match(source, /const canShowBundleEntries = computed\(\(\) => hasBundleStoreEntryAccess\(userStore\.userInfo\)\)/)
  assert.match(source, /<el-dropdown-item v-if="canShowBundleEntries" command="membership"/)
  assert.match(source, /<button v-if="canShowBundleEntries" class="mobile-action-btn"[^>]*handleUserMenuCommand\('membership'\)/)
})

test('HomeBanner filters bundle-only slides and cycles through the visible slides', async () => {
  const source = await readSource('../src/views/home/components/HomeBanner.vue')

  assert.match(
    source,
    /const goToActivation = \(\) => \{\s*router\.push\(addLocaleToPath\('\/activate', localeStore\.currentLocale\)\)\s*\}/,
  )
  assert.match(source, /id: 'activation',[\s\S]*?primaryAction: goToActivation/)
  const activationSlideSource = source.slice(source.indexOf("id: 'activation'"), source.indexOf("id: 'studio'"))
  assert.ok(activationSlideSource.startsWith("id: 'activation'"))
  assert.doesNotMatch(activationSlideSource, /requiresBundle/)
  assert.match(activationSlideSource, /compactActions: true/)
  assert.match(activationSlideSource, /hideMetrics: true/)
  assert.match(activationSlideSource, /imageSrc: '\/home-hero-activation\.svg'/)
  assert.match(
    source,
    /import \{[^}]*hasBundleStoreEntryAccess[^}]*\} from '@\/utils\/entitlements'/,
  )
  assert.match(source, /requiresBundle\?: boolean/)
  assert.match(source, /const allSlides: HeroSlide\[\] = \[/)
  const storeSlideSource = source.slice(source.indexOf("id: 'store'"), source.indexOf("id: 'studio'"))
  assert.ok(storeSlideSource.startsWith("id: 'store'"))
  assert.doesNotMatch(storeSlideSource, /requiresBundle/)
  assert.match(source, /id: 'studio',[\s\S]*?requiresBundle: true/)
  assert.match(
    source,
    /const canShowBundleEntries = computed\(\(\) => hasBundleStoreEntryAccess\(userStore\.userInfo\)\)/,
  )
  assert.match(
    source,
    /const visibleSlides = computed\(\(\) => props\.premiumOnly\s*\? allSlides\.filter\(\(slide\) => slide\.id === 'premium'\)\s*:\s*allSlides\.filter\(\(slide\) => !slide\.requiresBundle \|\| canShowBundleEntries\.value\)\)/,
  )
  assert.match(source, /v-for="\(slide, index\) in visibleSlides"/)
  assert.match(source, /visibleSlides\.value\[activeSlideIndex\.value\][\s\S]*?visibleSlides\.value\[0\]/)
  assert.match(
    source,
    /watch\(visibleSlides, \(slides\) => \{\s*if \(activeSlideIndex\.value >= slides\.length\) \{\s*activeSlideIndex\.value = 0/,
  )
  assert.match(source, /% visibleSlides\.value\.length/)
})

test('SearchView hides only the empty-state Studio action without bundle access', async () => {
  const source = await readSource('../src/views/search/SearchView.vue')

  assert.match(
    source,
    /import \{[^}]*hasBundleStoreEntryAccess[^}]*\} from '@\/utils\/entitlements'/,
  )
  assert.match(
    source,
    /const canShowBundleEntries = computed\(\(\) => hasBundleStoreEntryAccess\(userStore\.userInfo\)\)/,
  )
  assert.match(
    source,
    /<button\s+v-if="canShowBundleEntries"\s+class="state-studio-btn"[^>]*@click="openStudio">[\s\S]*?search\.createInStudio[\s\S]*?<\/button>/,
  )
  assert.match(
    source,
    /<button class="state-studio-btn" type="button" @click="retrySearch">\{\{ t\('search\.retry'\) \}\}<\/button>/,
  )
})

test('ProductDetail hides Customize in Studio without bundle access', async () => {
  const source = await readSource('../src/views/products/ProductDetail.vue')

  assert.match(
    source,
    /import \{[^}]*hasBundleStoreEntryAccess[^}]*\} from '@\/utils\/entitlements'/,
  )
  assert.match(
    source,
    /const canShowBundleEntries = computed\(\(\) => hasBundleStoreEntryAccess\(userStore\.userInfo\)\)/,
  )
  assert.match(
    source,
    /<button\s+v-if="product\?\.appId && canShowBundleEntries"[\s\S]*?@click="handleCustomizeInStudio"[\s\S]*?product\.customizeInStudio[\s\S]*?<\/button>/,
  )
})

test('UserProfile hides the Studio section without bundle access', async () => {
  const source = await readSource('../src/views/user-center/UserProfile.vue')

  assert.match(
    source,
    /import \{[^}]*hasBundleStoreEntryAccess[^}]*\} from '@\/utils\/entitlements'/,
  )
  assert.match(
    source,
    /const canShowBundleEntries = computed\(\(\) => hasBundleStoreEntryAccess\(userInfo\.value\)\)/,
  )
  assert.match(
    source,
    /<!-- Section: Studio -->\s*<div v-if="canShowBundleEntries" class="section">/,
  )
})

test('ProductAdminPanel keeps the Studio tool available to administrators', async () => {
  const source = await readSource('../src/components/ProductAdminPanel.vue')

  assert.match(source, /@click="openProductInStudio"/)
  assert.doesNotMatch(source, /hasBundleStoreEntryAccess/)
})
