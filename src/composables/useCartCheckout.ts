import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { requireCheckoutAdmission, createCartCheckout, purchaseCallback } from '@/api/purchase'
import type { CartCheckoutItemRequest } from '@/api/purchase'
import { initializePaddle, loadPaddle } from '@/utils/paddle'
import { useLocaleStore } from '@/store/locale'
import { translate } from '@/i18n'

declare global {
  interface Window {
    Paddle?: any
  }
}

interface CartAttempt {
  owner: symbol
  opened: boolean
}

let activeCheckout: CartAttempt | null = null

interface CartCheckoutOptions {
  emailSession?: string
  expectedAmounts?: number[]
  expectedTotal?: number
  onPriceChanged?: () => void
  displayMode?: 'overlay' | 'inline'
  frameTarget?: string
  frameInitialHeight?: number
  frameStyle?: string
}

const buildCheckoutSettings = (options: CartCheckoutOptions) => {
  if (options.displayMode !== 'inline') {
    return { displayMode: 'overlay' }
  }

  if (!options.frameTarget || !document.getElementsByClassName(options.frameTarget)[0]) {
    console.warn('Paddle inline checkout frame target was not found; falling back to overlay checkout.')
    return { displayMode: 'overlay' }
  }

  return {
    displayMode: 'inline',
    frameTarget: options.frameTarget,
    ...(options.frameInitialHeight ? { frameInitialHeight: options.frameInitialHeight } : {}),
    ...(options.frameStyle ? { frameStyle: options.frameStyle } : {}),
  }
}

export function useCartCheckout() {
  const loading = ref(false)
  const owner = Symbol('cart')
  const localeStore = useLocaleStore()
  const t = (key: string) => translate(key, localeStore.currentLocale)

  const closeCheckout = () => {
    const current = activeCheckout
    if (!current || current.owner !== owner) return
    activeCheckout = null
    loading.value = false
    if (current.opened && typeof window !== 'undefined') {
      window.Paddle?.Checkout?.close?.()
    }
  }

  const checkout = async (
    items: CartCheckoutItemRequest[],
    email: string,
    onSuccess?: () => void,
    options: CartCheckoutOptions = {}
  ) => {
    if (loading.value || activeCheckout) return
    if (!items.length) {
      ElMessage.warning(t('cart.error.empty'))
      return
    }
    const checkoutEmail = email.trim().toLowerCase()
    if (!checkoutEmail) {
      ElMessage.warning(t('cart.error.emailRequired'))
      return
    }
    const current: CartAttempt = { owner, opened: false }
    activeCheckout = current
    loading.value = true
    try {
      await loadPaddle()
      if (activeCheckout !== current) return
      const checkoutData = await createCartCheckout({ items, email: checkoutEmail, emailSession: options.emailSession })
      if (activeCheckout !== current) return
      const transactionId = checkoutData?.transactionId?.trim()
      if (!transactionId) throw new Error('Missing checkout transaction')
      const expected = options.expectedAmounts
      if ((expected && (checkoutData.items?.length !== items.length || items.some((item, index) => {
        const received = checkoutData.items[index]
        return received?.appId !== item.appId || received.quantity !== 1 || received.amount !== expected[index]
      }))) || (options.expectedTotal !== undefined && checkoutData.grandTotal !== options.expectedTotal)) {
        activeCheckout = null
        loading.value = false
        ElMessage.warning(t('cart.error.priceChanged'))
        options.onPriceChanged?.()
        return
      }
      const checkoutOptions: Record<string, any> = {
        transactionId,
        settings: { ...buildCheckoutSettings(options), allowLogout: false },
      }
      if (checkoutEmail) {
        checkoutOptions.customer = {
          email: checkoutEmail,
        }
      }
      try {
        await requireCheckoutAdmission()
      } catch {
        if (activeCheckout !== current) return
        activeCheckout = null
        loading.value = false
        return
      }
      if (activeCheckout !== current) return
      initializePaddle(window.Paddle, async event => {
        if (activeCheckout !== current) return
        if (event.name === 'checkout.completed') {
          try {
            await purchaseCallback({ transaction_id: transactionId })
          } catch {
            console.warn('Payment completed but purchase sync failed')
          }
          if (activeCheckout !== current) return
          activeCheckout = null
          loading.value = false
          onSuccess?.()
          window.location.href = '/payment/success'
        } else if (event.name === 'checkout.closed' || event.name === 'checkout.error') {
          loading.value = false
          activeCheckout = null
        }
      }, transactionId)
      current.opened = true
      window.Paddle.Checkout.open(checkoutOptions)
    } catch (error: any) {
      if (activeCheckout !== current) return
      console.error('Cart checkout failed')
      if (!error?.code && !error?.msg) {
        ElMessage.error(t('cart.error.checkoutFailed'))
      }
      activeCheckout = null
      loading.value = false
    }
  }

  return {
    loading,
    checkout,
    closeCheckout,
  }
}
