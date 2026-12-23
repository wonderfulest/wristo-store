import assert from 'node:assert/strict'
import test from 'node:test'
import { reactive, nextTick } from 'vue'
import { loadClientVueComponent, mountWithHostRenderer } from './helpers/vueHostRenderer.mjs'

test('lazy thumbnail falls back once and retries WebP for a new product', async () => {
  const component = await loadClientVueComponent(
    new URL('../src/components/HeroThumbnail.vue', import.meta.url).pathname,
  )
  let errors = 0
  const props = reactive({ src: 'https://cdn.wristo.io/hero/old.png', alt: 'Face', onError: () => errors++ })
  const host = await mountWithHostRenderer(component, props)
  const img = host.find(node => node.type === 'img')
  assert.equal(img.props.src, props.src + '.w400.webp')
  assert.equal(img.props.alt, 'Face')
  assert.equal(img.props.loading, 'lazy')
  await host.trigger(img, 'error')
  assert.equal(img.props.src, props.src)
  assert.equal(errors, 0)
  await host.trigger(img, 'error')
  assert.equal(errors, 1)
  props.src = 'https://cdn.wristo.io/products/123/raw.png'
  await nextTick()
  assert.equal(img.props.src, props.src + '.w400.webp')
  host.unmount()
})
