import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { build } from 'esbuild'
import { transformWithEsbuild } from 'vite'

const productGalleryUrl = new URL('../src/utils/productGallery.ts', import.meta.url)
const productImageGalleryUrl = new URL('../src/components/ProductImageGallery.vue', import.meta.url)
const productDetailUrl = new URL('../src/views/products/ProductDetail.vue', import.meta.url)
const productTypesUrl = new URL('../src/types/product.ts', import.meta.url)
const productShareImagesAdminApiUrl = new URL('../src/api/product-share-images.ts', import.meta.url)
const productShareImagePolicyUrl = new URL('../src/utils/productShareImagePolicy.ts', import.meta.url)
const shareImageManagerUrl = new URL('../src/views/admin/ShareImageManager.vue', import.meta.url)
const productGallerySource = await readFile(productGalleryUrl, 'utf8')

test('product gallery switches the main viewport between circular and rounded-square shapes', async () => {
  const source = await readFile(productImageGalleryUrl, 'utf8')

  assert.match(source, /class="product-gallery__watchface"/)
  assert.match(
    source,
    /'product-gallery__watchface--circle': selectedItem\.shape === 'circle'/,
  )
  assert.match(
    source,
    /\.product-gallery__watchface--circle\s*\{[\s\S]*?border-radius:\s*50%;/,
  )
  assert.match(
    source,
    /\.product-gallery__watchface--rounded-square\s*\{[\s\S]*?border-radius:\s*24px;/,
  )
  assert.match(
    source,
    /\.product-gallery__thumbnail img\s*\{[\s\S]*?object-fit:\s*contain;/,
  )
  assert.doesNotMatch(
    source,
    /\.product-gallery__thumbnail img\s*\{[\s\S]*?border-radius:\s*50%;/,
  )
})

const extractInterfaceBody = (source, interfaceName) => {
  const match = source.match(
    new RegExp(`export interface ${interfaceName}\\s*\\{([\\s\\S]*?)^\\}`, 'm'),
  )
  assert.ok(match, `Expected exported interface ${interfaceName}`)
  return match[1]
}

const extractExportedConstBlock = (source, functionName) => {
  const startMarker = `export const ${functionName}`
  const start = source.indexOf(startMarker)
  assert.notEqual(start, -1, `Expected exported function ${functionName}`)
  const nextExport = source.indexOf('\nexport const ', start + startMarker.length)
  return source.slice(start, nextExport === -1 ? source.length : nextExport)
}
const { code: productGalleryModuleCode } = await transformWithEsbuild(
  productGallerySource,
  productGalleryUrl.pathname,
  {
    loader: 'ts',
    format: 'esm',
    target: 'es2020',
  },
)
const productGalleryModuleUrl =
  `data:text/javascript;base64,${Buffer.from(productGalleryModuleCode).toString('base64')}`
const {
  createProductGalleryItems,
  moveShareImageIds,
  reorderProductShareImageSources,
  reorderShareImageIdsAtTarget,
  resolveAddImagesLabel,
  resolveAvailableGalleryItems,
  resolveCircularGalleryUrl,
  resolveGallerySwipeDirection,
  resolveGallerySelectedIndex,
  resolveProductGalleryShape,
  resolveProductShareImageUrl,
  resolveSelectionAfterItemsChange,
} = await import(productGalleryModuleUrl)

test('resolveProductGalleryShape makes hero and raw image names circular', () => {
  assert.equal(resolveProductGalleryShape('Hero.PNG'), 'circle')
  assert.equal(resolveProductGalleryShape('watchface-raw.webp'), 'circle')
  assert.equal(
    resolveProductGalleryShape('https://cdn.example.com/images/preview_hero.png?size=large'),
    'circle',
  )
})

test('resolveProductGalleryShape keeps other image names rounded-square', () => {
  assert.equal(resolveProductGalleryShape('lifestyle.png'), 'rounded-square')
  assert.equal(resolveProductGalleryShape('https://cdn.example.com/social/card-01.jpg'), 'rounded-square')
})

const sourceGalleryItems = [
  {
    key: 'share-a',
    url: 'https://cdn.example.com/a.png',
    alt: 'A',
    kind: 'share',
    sourceId: 'a',
  },
  {
    key: 'share-b',
    url: 'https://cdn.example.com/b.png',
    alt: 'B',
    kind: 'share',
    sourceId: 'b',
  },
  {
    key: 'share-c',
    url: 'https://cdn.example.com/c.png',
    alt: 'C',
    kind: 'share',
    sourceId: 'c',
  },
]
const fallbackGalleryItem = {
  key: 'fixed',
  url: 'https://cdn.example.com/fallback.png',
  alt: 'Fallback',
  kind: 'fixed',
  sourceId: null,
}

test('resolveProductShareImageUrl prefers trimmed imageUrl over nested image URL', () => {
  assert.equal(
    resolveProductShareImageUrl({
      imageUrl: '  https://cdn.example.com/direct.png  ',
      image: { url: 'https://cdn.example.com/nested.png' },
    }),
    'https://cdn.example.com/direct.png',
  )
})

test('resolveProductShareImageUrl falls back to the trimmed nested image URL', () => {
  assert.equal(
    resolveProductShareImageUrl({
      imageUrl: '   ',
      image: { url: '  https://cdn.example.com/nested.png  ' },
    }),
    'https://cdn.example.com/nested.png',
  )
})

test('createProductGalleryItems keeps the fixed app image first and preserves valid share image order', () => {
  const items = createProductGalleryItems(
    [
      { id: 3, imageUrl: '  https://cdn.example.com/third.png  ', altText: ' Third ' },
      { id: 1, imageUrl: '   ', image: { url: '   ' }, altText: 'Empty' },
      { id: 2, image: { url: ' https://cdn.example.com/second.png ' } },
      { id: 4, imageUrl: 'https://cdn.example.com/third.png', altText: 'Duplicate' },
      { id: 5, imageUrl: 'https://cdn.example.com/fallback.png', altText: 'Fixed duplicate' },
    ],
    '  https://cdn.example.com/fallback.png  ',
    'Product name',
  )

  assert.deepEqual(items, [
    {
      key: 'fixed',
      url: 'https://cdn.example.com/fallback.png',
      alt: 'Product name',
      kind: 'fixed',
      sourceId: null,
      shape: 'rounded-square',
    },
    {
      key: 'share-3',
      url: 'https://cdn.example.com/third.png',
      alt: 'Third',
      kind: 'share',
      sourceId: 3,
      downloadUrl: 'https://cdn.example.com/third.png',
      shape: 'rounded-square',
    },
    {
      key: 'share-2',
      url: 'https://cdn.example.com/second.png',
      alt: 'Product name',
      kind: 'share',
      sourceId: 2,
      downloadUrl: 'https://cdn.example.com/second.png',
      shape: 'rounded-square',
    },
  ])
})

test('createProductGalleryItems uses trimmed alt text before the product name', () => {
  assert.deepEqual(
    createProductGalleryItems(
      [{ id: 'hero', imageUrl: 'https://cdn.example.com/hero.png', altText: '  Hero view  ' }],
      'https://cdn.example.com/fallback.png',
      'Product name',
    ),
    [
      {
        key: 'fixed',
        url: 'https://cdn.example.com/fallback.png',
        alt: 'Product name',
        kind: 'fixed',
        sourceId: null,
        shape: 'rounded-square',
      },
      {
        key: 'share-hero',
        url: 'https://cdn.example.com/hero.png',
        alt: 'Hero view',
        kind: 'share',
        sourceId: 'hero',
        downloadUrl: 'https://cdn.example.com/hero.png',
        shape: 'circle',
      },
    ],
  )
})

test('createProductGalleryItems carries the filename-derived display shape', () => {
  const items = createProductGalleryItems(
    [
      {
        id: 1,
        fileName: 'raw.png',
        previewUrl: 'https://cdn.example.com/previews/uuid.webp',
        imageUrl: 'https://cdn.example.com/originals/uuid.png',
      },
      {
        id: 2,
        fileName: 'lifestyle-square.png',
        imageUrl: 'https://cdn.example.com/originals/hero-in-url-but-not-name.png',
      },
    ],
    'https://cdn.example.com/fallback-hero.png',
    'Product name',
  )

  assert.equal(items[0].shape, 'circle')
  assert.equal(items[1].shape, 'circle')
  assert.equal(items[2].shape, 'rounded-square')
})

test('createProductGalleryItems returns valid share images when the fixed image is empty', () => {
  assert.deepEqual(
    createProductGalleryItems(
      [{ id: 1, imageUrl: '  https://cdn.example.com/share.png  ' }],
      '   ',
      'Product name',
    ),
    [
      {
        key: 'share-1',
        url: 'https://cdn.example.com/share.png',
        alt: 'Product name',
        kind: 'share',
        sourceId: 1,
        downloadUrl: 'https://cdn.example.com/share.png',
        shape: 'rounded-square',
      },
    ],
  )
})

test('createProductGalleryItems returns an empty list when share images and fallback are empty', () => {
  assert.deepEqual(createProductGalleryItems([], '   ', 'Product name'), [])
})

test('resolveAvailableGalleryItems filters failed URLs from the complete item list', () => {
  const items = [fallbackGalleryItem, ...sourceGalleryItems]
  assert.deepEqual(
    resolveAvailableGalleryItems(
      items,
      new Set([fallbackGalleryItem.url, sourceGalleryItems[1].url]),
    ),
    [sourceGalleryItems[0], sourceGalleryItems[2]],
  )
})

test('resolveAvailableGalleryItems returns an empty list when every URL failed', () => {
  assert.deepEqual(
    resolveAvailableGalleryItems(
      sourceGalleryItems,
      new Set(sourceGalleryItems.map((item) => item.url)),
    ),
    [],
  )
})

test('resolveCircularGalleryUrl wraps in both directions', () => {
  assert.equal(
    resolveCircularGalleryUrl(sourceGalleryItems, sourceGalleryItems[2].url, 1),
    sourceGalleryItems[0].url,
  )
  assert.equal(
    resolveCircularGalleryUrl(sourceGalleryItems, sourceGalleryItems[0].url, -1),
    sourceGalleryItems[2].url,
  )
  assert.equal(
    resolveCircularGalleryUrl(sourceGalleryItems, sourceGalleryItems[1].url, 1),
    sourceGalleryItems[2].url,
  )
})

test('resolveCircularGalleryUrl handles empty items and missing selections', () => {
  assert.equal(resolveCircularGalleryUrl([], null, 1), null)
  assert.equal(resolveCircularGalleryUrl(sourceGalleryItems, 'missing', 1), sourceGalleryItems[0].url)
  assert.equal(resolveCircularGalleryUrl(sourceGalleryItems, 'missing', -1), sourceGalleryItems[2].url)
})

test('resolveSelectionAfterItemsChange preserves an existing selection', () => {
  assert.equal(
    resolveSelectionAfterItemsChange(
      sourceGalleryItems,
      sourceGalleryItems.slice().reverse(),
      sourceGalleryItems[1].url,
    ),
    sourceGalleryItems[1].url,
  )
})

test('resolveSelectionAfterItemsChange selects the item at the deleted selection index', () => {
  assert.equal(
    resolveSelectionAfterItemsChange(
      sourceGalleryItems,
      [sourceGalleryItems[0], sourceGalleryItems[2]],
      sourceGalleryItems[1].url,
    ),
    sourceGalleryItems[2].url,
  )
})

test('resolveSelectionAfterItemsChange selects the previous item after deleting the final selection', () => {
  assert.equal(
    resolveSelectionAfterItemsChange(
      sourceGalleryItems,
      sourceGalleryItems.slice(0, 2),
      sourceGalleryItems[2].url,
    ),
    sourceGalleryItems[1].url,
  )
})

test('resolveSelectionAfterItemsChange finds the nearest surviving item before a removed tail', () => {
  const extraItems = ['d', 'e'].map((id) => ({
    key: `share-${id}`,
    url: `https://cdn.example.com/${id}.png`,
    alt: id.toUpperCase(),
    kind: 'share',
    sourceId: id,
  }))

  assert.equal(
    resolveSelectionAfterItemsChange(
      [...sourceGalleryItems, ...extraItems],
      sourceGalleryItems.slice(0, 2),
      extraItems[0].url,
    ),
    sourceGalleryItems[1].url,
  )
})

test('resolveSelectionAfterItemsChange handles empty lists and selections absent before the change', () => {
  assert.equal(
    resolveSelectionAfterItemsChange(sourceGalleryItems, [], sourceGalleryItems[1].url),
    null,
  )
  assert.equal(
    resolveSelectionAfterItemsChange(sourceGalleryItems, sourceGalleryItems, 'missing'),
    sourceGalleryItems[0].url,
  )
  assert.equal(
    resolveSelectionAfterItemsChange([], sourceGalleryItems, null),
    sourceGalleryItems[0].url,
  )
})

test('moveShareImageIds swaps a known image with its adjacent item', () => {
  const ids = [10, 20, 30]

  assert.deepEqual(moveShareImageIds(ids, 20, -1), [20, 10, 30])
  assert.deepEqual(moveShareImageIds(ids, 20, 1), [10, 30, 20])
  assert.deepEqual(ids, [10, 20, 30])
  assert.match(
    extractExportedConstBlock(productGallerySource, 'moveShareImageIds'),
    /ids:\s*readonly number\[\]/,
  )
})

test('moveShareImageIds returns a copy at boundaries and for unknown IDs', () => {
  const ids = [10, 20, 30]
  for (const result of [
    moveShareImageIds(ids, 10, -1),
    moveShareImageIds(ids, 30, 1),
    moveShareImageIds(ids, 99, 1),
  ]) {
    assert.deepEqual(result, ids)
    assert.notEqual(result, ids)
  }
})

test('reorderShareImageIdsAtTarget follows drag direction around the target', () => {
  const ids = [1, 2, 3]
  const adjacentRight = reorderShareImageIdsAtTarget?.(ids, 2, 3)
  const movedToEnd = reorderShareImageIdsAtTarget?.(ids, 1, 3)
  const movedLeft = reorderShareImageIdsAtTarget?.(ids, 3, 1)

  assert.deepEqual(adjacentRight, [1, 3, 2])
  assert.deepEqual(movedToEnd, [2, 3, 1])
  assert.deepEqual(movedLeft, [3, 1, 2])
  assert.deepEqual(ids, [1, 2, 3])
  assert.notEqual(adjacentRight, ids)
  assert.notEqual(movedToEnd, ids)
  assert.notEqual(movedLeft, ids)
})

test('reorderShareImageIdsAtTarget returns a copy for unknown and identical IDs', () => {
  const ids = [1, 2, 3]
  for (const result of [
    reorderShareImageIdsAtTarget?.(ids, 99, 2),
    reorderShareImageIdsAtTarget?.(ids, 2, 99),
    reorderShareImageIdsAtTarget?.(ids, 2, 2),
  ]) {
    assert.deepEqual(result, ids)
    assert.notEqual(result, ids)
  }
})

test('reorderProductShareImageSources returns a new complete source list in the requested order', () => {
  const sources = [
    { id: 10, imageUrl: 'ten.png' },
    { id: 20, imageUrl: 'twenty.png' },
    { id: 30, imageUrl: 'thirty.png' },
  ]

  const reordered = reorderProductShareImageSources?.(sources, [30, 10, 20])

  assert.deepEqual(reordered, [sources[2], sources[0], sources[1]])
  assert.notEqual(reordered, sources)
  assert.deepEqual(sources.map((source) => source.id), [10, 20, 30])
})

test('reorderProductShareImageSources rejects duplicate, missing, and external IDs', () => {
  const sources = [{ id: 10 }, { id: 20 }, { id: 30 }]

  assert.equal(reorderProductShareImageSources?.(sources, [10, 10, 30]), null)
  assert.equal(reorderProductShareImageSources?.(sources, [10, 20]), null)
  assert.equal(reorderProductShareImageSources?.(sources, [10, 20, 99]), null)
})

test('resolveGallerySwipeDirection maps horizontal swipes to carousel deltas', () => {
  assert.equal(resolveGallerySwipeDirection?.(100, 100, 40, 106), 1)
  assert.equal(resolveGallerySwipeDirection?.(100, 100, 160, 96), -1)
})

test('resolveGallerySwipeDirection ignores short and predominantly vertical gestures', () => {
  assert.equal(resolveGallerySwipeDirection?.(100, 100, 53, 100), null)
  assert.equal(resolveGallerySwipeDirection?.(100, 100, 40, 180), null)
})

test('resolveAddImagesLabel prioritizes upload progress', () => {
  assert.equal(resolveAddImagesLabel?.(true, true), 'Uploading…')
})

test('resolveAddImagesLabel invites uploads while capacity remains', () => {
  assert.equal(resolveAddImagesLabel?.(false, true), 'Add images')
})

test('resolveAddImagesLabel reports the image limit when uploads are unavailable', () => {
  assert.equal(resolveAddImagesLabel?.(false, false), '8 image limit')
})

test('resolveGallerySelectedIndex returns the selected preview index', () => {
  assert.equal(
    resolveGallerySelectedIndex(sourceGalleryItems, sourceGalleryItems[1].url),
    1,
  )
  assert.equal(resolveGallerySelectedIndex(sourceGalleryItems, 'missing'), 0)
})

test('ProductImageGallery exposes accessible preview, selection, failure, and responsive contracts', async () => {
  const source = await readFile(productImageGalleryUrl, 'utf8')

  assert.match(source, /:preview-src-list="previewSrcList"/)
  assert.match(source, /:initial-index="selectedIndex"/)
  assert.match(source, /preview-teleported/)
  assert.match(source, /showPreview/)
  assert.match(source, /@keydown\.(?:enter|space)/)
  assert.equal((source.match(/tabindex="0"/g) ?? []).length, 1)
  assert.match(source, /aria-roledescription="carousel"/)
  assert.match(source, /@click="showPreview"/)
  assert.doesNotMatch(source, /role="button"/)
  assert.match(source, /<button/)
  assert.match(source, /:aria-current="[^\"]+"/)
  assert.match(source, /@click="selectImage\([^\"]+\)"/)
  assert.match(source, /@error="handleImageError\([^\"]+\)"/)
  assert.match(source, /v-if="availableItems\.length > 1"/)
  assert.match(source, /role="group"/)
  assert.match(source, /overflow-x:\s*auto/)
  assert.match(source, /@media\s*\([^)]*max-width:/)
  assert.match(source, /resolveSelectionAfterItemsChange/)
  assert.doesNotMatch(source, /\bsourceItems\b/)
  assert.doesNotMatch(source, /\bfallbackItem\b/)
})

test('ProductImageGallery uses original or HD URLs for the selected large image and fullscreen preview', async () => {
  const source = await readFile(productImageGalleryUrl, 'utf8')

  assert.doesNotMatch(source, /Download HD/)
  assert.doesNotMatch(source, /product-gallery__download/)
  assert.match(source, /:src="selectedDisplayUrl"/)
  assert.match(
    source,
    /const selectedDisplayUrl = computed\(\(\) => selectedItem\.value\?\.downloadUrl \|\| selectedItem\.value\?\.url \|\| ''\)/,
  )
  assert.match(
    source,
    /const previewSrcList = computed\(\(\) =>\s*availableItems\.value\.map\(\(item\) => item\.downloadUrl \|\| item\.url\),?\s*\)/,
  )
  assert.match(source, /<HeroThumbnail :src="item\.url"/)
})

test('ProductImageGallery removes the square stage around the circular foreground', async () => {
  const source = await readFile(productImageGalleryUrl, 'utf8')

  assert.match(
    source,
    /\.product-gallery__stage\s*\{[\s\S]*?border:\s*0;[\s\S]*?background:\s*transparent;[\s\S]*?box-shadow:\s*none;/,
  )
  assert.doesNotMatch(source, /:style="galleryStageStyle"/)
  assert.doesNotMatch(source, /--gallery-backdrop-image/)
  assert.doesNotMatch(source, /\.product-gallery__stage::before/)
  assert.doesNotMatch(source, /\.product-gallery__stage::after/)
  assert.match(source, /fit="contain"/)
  assert.match(source, /\.product-gallery__main-image\s*:deep\(\.el-image__inner\)/)
  assert.match(source, /filter:\s*drop-shadow\(/)
  assert.match(source, /\.product-gallery__thumbnails\s*\{[\s\S]*?border:/)
  assert.match(source, /\.product-gallery__thumbnails\s*\{[\s\S]*?background:/)
})

test('ProductImageGallery gives the mobile main image the full stage width with overlay controls', async () => {
  const source = await readFile(productImageGalleryUrl, 'utf8')

  assert.match(
    source,
    /@media \(max-width: 640px\)[\s\S]*?\.product-gallery__stage\s*\{[\s\S]*?grid-template-columns:\s*minmax\(0, 1fr\);/,
  )
  assert.match(
    source,
    /@media \(max-width: 640px\)[\s\S]*?\.product-gallery__carousel-button\s*\{[\s\S]*?position:\s*absolute;/,
  )
  assert.match(
    source,
    /@media \(max-width: 640px\)[\s\S]*?\.product-gallery__carousel-button--previous\s*\{[\s\S]*?left:\s*6px;/,
  )
  assert.match(
    source,
    /@media \(max-width: 640px\)[\s\S]*?\.product-gallery__carousel-button--next\s*\{[\s\S]*?right:\s*6px;/,
  )
})

test('ProductImageGallery preserves its interaction markers on the storefront stage surface', async () => {
  const source = await readFile(productImageGalleryUrl, 'utf8')

  assert.match(source, /\.product-gallery__stage\s*\{[\s\S]*?background:\s*transparent/)
  assert.match(source, /fit="contain"/)
  assert.match(source, /@keydown\.left\.prevent="showPreviousImage"/)
  assert.match(source, /@keydown\.right\.prevent="showNextImage"/)
  assert.match(source, /:aria-current="item\.url === selectedUrl \? 'true' : undefined"/)
  assert.match(source, /\.product-gallery__thumbnail--active/)
})

test('ProductImageGallery declares opt-in management props and typed events', async () => {
  const source = await readFile(productImageGalleryUrl, 'utf8')

  for (const prop of [
    /editable\?:\s*boolean/,
    /canAddImages\?:\s*boolean/,
    /uploading\?:\s*boolean/,
    /deletingId\?:\s*number\s*\|\s*null/,
    /reordering\?:\s*boolean/,
  ]) {
    assert.match(source, prop)
  }
  assert.match(source, /editable:\s*false/)
  assert.match(source, /canAddImages:\s*true/)
  assert.match(source, /uploading:\s*false/)
  assert.match(source, /deletingId:\s*null/)
  assert.match(source, /reordering:\s*false/)
  assert.match(source, /'add-images':\s*\[files:\s*File\[\]\]/)
  assert.match(source, /'delete-image':\s*\[id:\s*number\]/)
  assert.match(source, /'reorder-images':\s*\[ids:\s*number\[\]\]/)
})

test('ProductImageGallery offers manual circular, keyboard, and touch navigation without autoplay', async () => {
  const source = await readFile(productImageGalleryUrl, 'utf8')

  assert.match(source, /aria-label="Previous image"/)
  assert.match(source, /aria-label="Next image"/)
  assert.match(source, /resolveCircularGalleryUrl/)
  assert.match(source, /@keydown\.left\.prevent="showPreviousImage"/)
  assert.match(source, /@keydown\.right\.prevent="showNextImage"/)
  assert.match(source, /@touchstart="handleTouchStart"/)
  assert.match(source, /@touchend="handleTouchEnd"/)
  assert.match(source, /@touchcancel="handleTouchCancel"/)
  assert.match(source, /resolveGallerySwipeDirection/)
  assert.match(source, /touch-action:\s*pan-y pinch-zoom/)
  assert.match(source, /grid-template-areas:\s*['"]previous image next['"]/)
  assert.match(source, /\.product-gallery__watchface\s*\{[\s\S]*grid-area:\s*image/)
  assert.match(
    source,
    /\.product-gallery__carousel-button--previous\s*\{[\s\S]*grid-area:\s*previous/,
  )
  assert.match(
    source,
    /\.product-gallery__carousel-button--next\s*\{[\s\S]*grid-area:\s*next/,
  )
  assert.doesNotMatch(source, /setInterval|setTimeout|autoplay/i)
})

test('ProductImageGallery keeps thumbnails accessible and reveals the row for editable single images', async () => {
  const source = await readFile(productImageGalleryUrl, 'utf8')

  assert.match(source, /v-if="editable\s*\|\|\s*availableItems\.length\s*>\s*1"/)
  assert.match(source, /:aria-current="item\.url === selectedUrl \? 'true' : undefined"/)
  assert.match(source, /:aria-label="`View \$\{item\.alt\}`"/)
  assert.match(source, /thumbnailRefs/)
  assert.match(source, /scrollIntoView/)
  assert.match(source, /typeof window === 'undefined'/)
  assert.match(source, /typeof thumbnail\.scrollIntoView !== 'function'/)
  assert.match(source, /prefers-reduced-motion:\s*reduce/)
})

test('ProductImageGallery emits editable-only add and delete actions with shared upload policy', async () => {
  const source = await readFile(productImageGalleryUrl, 'utf8')

  assert.match(source, /SUPPORTED_SHARE_IMAGE_TYPES/)
  assert.match(source, /\[\.\.\.SUPPORTED_SHARE_IMAGE_TYPES\]\.join\(','\)/)
  assert.match(source, /type="file"/)
  assert.match(source, /multiple/)
  assert.match(source, /tabindex="-1"/)
  assert.match(source, /aria-hidden="true"/)
  assert.match(source, /@change="handleFileSelection"/)
  assert.match(source, /:aria-label="addImagesLabel"/)
  assert.match(source, /@click="openFilePicker"/)
  assert.match(source, /input\.value\s*=\s*''/)
  assert.match(source, /emit\('add-images',\s*files\)/)
  assert.match(source, /resolveAddImagesLabel/)
  assert.equal((source.match(/\{\{ addImagesLabel \}\}/g) ?? []).length, 1)
  assert.doesNotMatch(source, /<small>8 image limit<\/small>/)
  assert.match(source, /item\.kind === 'share'/)
  assert.match(source, /@click\.stop="deleteImage\(item\)"/)
  assert.match(source, /emit\('delete-image',\s*item\.sourceId\)/)
})

test('ProductImageGallery reorders only share images and disables management while busy', async () => {
  const source = await readFile(productImageGalleryUrl, 'utf8')

  assert.match(source, /const busy = computed\(/)
  assert.match(source, /props\.uploading[\s\S]*props\.deletingId !== null[\s\S]*props\.reordering/)
  assert.match(source, /:draggable="editable && item\.kind === 'share' && !busy"/)
  assert.match(source, /@dragstart="handleDragStart\(item, \$event\)"/)
  assert.match(source, /@drop(?:\.prevent)?="handleDrop\(item\)"/)
  assert.match(source, /reorderShareImageIdsAtTarget/)
  assert.match(source, /emit\('reorder-images',\s*reorderedIds\)/)
  assert.match(source, /aria-label="Move image left"/)
  assert.match(source, /aria-label="Move image right"/)
  assert.match(source, /moveShareImageIds/)
  assert.match(source, /:disabled="busy/)
})

test('public product share image DTO exposes only the public response fields', async () => {
  const productTypesSource = await readFile(productTypesUrl, 'utf8')
  const publicDtoBody = extractInterfaceBody(productTypesSource, 'ProductShareImagePublicVO')
  const publicFields = [...publicDtoBody.matchAll(/^\s*(\w+)(\?)?:\s*([^\n]+)$/gm)].map(
    ([, name, optional, type]) => ({ name, optional: Boolean(optional), type: type.trim() }),
  )

  assert.deepEqual(publicFields, [
    { name: 'id', optional: false, type: 'number' },
    { name: 'sortOrder', optional: false, type: 'number | null' },
    { name: 'altText', optional: false, type: 'string | null' },
    { name: 'imageUrl', optional: false, type: 'string' },
    { name: 'previewUrl', optional: true, type: 'string | null' },
    { name: 'downloadUrl', optional: true, type: 'string | null' },
    { name: 'type', optional: true, type: 'string' },
    { name: 'width', optional: true, type: 'number | null' },
    { name: 'height', optional: true, type: 'number | null' },
  ])
})

test('admin product share image DTO and API retain the full admin contract', async () => {
  const [productTypesSource, adminApiSource] = await Promise.all([
    readFile(productTypesUrl, 'utf8'),
    readFile(productShareImagesAdminApiUrl, 'utf8'),
  ])
  assert.match(productTypesSource, /export type ProductShareImageVO = ProductImageVO/)
  const adminDtoBody = extractInterfaceBody(productTypesSource, 'ProductImageVO')

  for (const field of [
    'id',
    'productId',
    'imageId',
    'type',
    'sortOrder',
    'altText',
    'imageUrl',
    'fileName',
    'isActive',
    'image',
  ]) {
    assert.match(adminDtoBody, new RegExp(`^\\s*${field}\\??:`, 'm'))
  }
  assert.match(adminApiSource, /import type \{ ProductShareImageVO \} from ['"]@\/types['"]/)
  assert.match(
    extractExportedConstBlock(adminApiSource, 'fetchProductShareImages'),
    /Promise<ProductShareImageVO\[\]>/,
  )
  assert.match(
    extractExportedConstBlock(adminApiSource, 'uploadProductShareImages'),
    /Promise<ProductShareImageVO\[\]>/,
  )
})

test('admin share image reorder API uses the atomic order endpoint and payload contract', async () => {
  const adminApiSource = await readFile(productShareImagesAdminApiUrl, 'utf8')
  const reorderApiBlock = extractExportedConstBlock(
    adminApiSource,
    'reorderProductShareImages',
  )

  assert.match(reorderApiBlock, /productImageIds:\s*number\[\]/)
  assert.match(reorderApiBlock, /Promise<ProductShareImageVO\[\]>/)
  assert.match(
    reorderApiBlock,
    /instance\.put\(`\/admin\/products\/\$\{appId\}\/images\/order`,\s*\{\s*productImageIds\s*\}\)/,
  )
})

test('share image upload policy exports the exact shared limits', async () => {
  const policySource = await readFile(productShareImagePolicyUrl, 'utf8')
  const { code } = await transformWithEsbuild(
    policySource,
    productShareImagePolicyUrl.pathname,
    {
      loader: 'ts',
      format: 'esm',
      target: 'es2020',
    },
  )
  const policyModuleUrl =
    `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`
  const policy = await import(policyModuleUrl)

  assert.equal(policy.MAX_SHARE_IMAGES, 8)
  assert.equal(policy.MAX_SHARE_IMAGE_FILE_SIZE_BYTES, 10 * 1024 * 1024)
  assert.deepEqual(
    [...policy.SUPPORTED_SHARE_IMAGE_TYPES],
    ['image/png', 'image/jpeg', 'image/webp'],
  )
})

test('ShareImageManager consumes upload limits only from the shared policy', async () => {
  const source = await readFile(shareImageManagerUrl, 'utf8')
  const policyImport = source.match(
    /^import\s*\{([^}]*)\}\s*from\s*['"]@\/utils\/productShareImagePolicy['"]$/m,
  )

  assert.ok(policyImport, 'Expected ShareImageManager to import the shared policy')
  const importedNames = policyImport[1]
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean)
    .sort()
  assert.deepEqual(importedNames, [
    'MAX_SHARE_IMAGES',
    'MAX_SHARE_IMAGE_FILE_SIZE_BYTES',
    'SUPPORTED_SHARE_IMAGE_TYPES',
  ].sort())

  for (const name of importedNames) {
    assert.doesNotMatch(source, new RegExp(`^const\\s+${name}\\s*=`, 'm'))
  }
  assert.doesNotMatch(source, /^const\s+MAX_FILE_SIZE_BYTES\s*=/m)
  assert.doesNotMatch(source, /^const\s+SUPPORTED_TYPES\s*=/m)
  assert.match(source, /SUPPORTED_SHARE_IMAGE_TYPES\.has\(file\.type\)/)
  assert.match(source, /file\.size > MAX_SHARE_IMAGE_FILE_SIZE_BYTES/)
})

test('public product detail consumes embedded images without an admin request', async () => {
  const [detail, gallery] = await Promise.all([readFile(productDetailUrl, 'utf8'), readFile(productImageGalleryUrl, 'utf8')])
  assert.match(gallery, /images: ProductShareImageSource\[\]/)
  assert.doesNotMatch(detail, /fetchProductShareImages|uploadProductShareImages|deleteProductShareImage|reorderProductShareImages/)
  assert.doesNotMatch(detail, /<ProductImageGallery[^>]*:editable=/)
})

test('image management requires the admin route and includes upload and delete busy states', async () => {
  const routes = await readFile(new URL('../src/router/routes.ts', import.meta.url), 'utf8')
  const manager = await readFile(shareImageManagerUrl, 'utf8')
  assert.match(routes, /path: '\/admin\/share-images'[^}]*requiresAuth: true[^}]*requiresAdmin: true/)
  assert.match(manager, /:loading="uploading"/)
  assert.match(manager, /:loading="deletingId === image.id"/)
  assert.match(manager, /v-loading="imagesLoading"/)
})

test('admin image reads and writes share the app-specific product images endpoint', async () => {
  const api = await readFile(productShareImagesAdminApiUrl, 'utf8')
  assert.match(api, /instance\.get\(`\/admin\/products\/\$\{appId\}\/images`\)/)
  assert.match(api, /instance\.post\(`\/admin\/products\/\$\{appId\}\/images`, formData/)
  assert.match(api, /instance\.delete\(`\/admin\/products\/\$\{appId\}\/images\/\$\{productImageId\}`\)/)
})

test('ProductDetail renders the unified productImages gallery returned by product detail', async () => {
  const productDetailSource = await readFile(productDetailUrl, 'utf8')

  assert.match(
    productDetailSource,
    /<ProductImageGallery[\s\S]*?:images="galleryImages"/,
  )
  assert.match(productDetailSource, /galleryWithAlt\(\s*product\.value\?\.productImages\?\.filter\(image => image\.isActive !== 0\) \|\| \[\],\s*faceCopy\.value/)
  assert.doesNotMatch(productDetailSource, /<ProductImageGallery[\s\S]*?:images="\[\]"/)
})

test('ProductDetail falls back across raw, preview, and Garmin product images', async () => {
  const productDetailSource = await readFile(productDetailUrl, 'utf8')
  assert.match(productDetailSource, /:fallback-image-url="productHeroImageUrl"/)
  assert.match(productDetailSource, /const productHeroImageUrl = computed\([^\n]*productCard\(product\.value\)\.image/)
  const result = await build({ entryPoints: ['src/utils/productCard.ts'], bundle: true, platform: 'node', format: 'esm', write: false })
  const { productCard } = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64'))
  const raw = 'https://gallery.example.test/raw.png'
  const preview = 'https://gallery.example.test/preview.png'
  const garmin = 'https://gallery.example.test/garmin.png'
  const cover = fields => productCard({ name: 'Summit', garminImageUrl: garmin, previewImageUrl: preview, ...fields }).image
  assert.equal(cover({ rawImageUrl: raw }), raw)
  assert.equal(cover({ rawImageUrl: '' }), preview)
  assert.equal(cover({ rawImageUrl: 'http://example.test/insecure.png' }), preview)
  assert.equal(cover({ previewImageUrl: '' }), garmin)
  assert.equal(cover({ previewImageUrl: '', garminImageUrl: '', productImages: [
    { isActive: 0, imageUrl: raw }, { isActive: 1, imageUrl: preview },
  ] }), preview)
})

test('ProductDetail watches route product IDs immediately instead of loading details only on mount', async () => {
  const productDetailSource = await readFile(productDetailUrl, 'utf8')

  assert.match(
    productDetailSource,
    /watch\(\s*\(\) => route\.params\.id,[\s\S]*?loadRouteProduct[\s\S]*?immediate:\s*true/,
  )
  assert.match(productDetailSource, /useLatestRouteProductLoad/)
  assert.match(productDetailSource, /getCurrentAppId: \(\) => product\.value\?\.appId \?\? null/)
  assert.doesNotMatch(productDetailSource, /onMounted\([\s\S]*?getProductDetail/)
})
