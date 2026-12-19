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

let activeCheckout:
  | {
      transactionId: string
      onSuccess?: () => void
      setLoading: (value: boolean) => void
    }
  | null = null

interface CartCheckoutOptions {
  emailSession?: string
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
  const localeStore = useLocaleStore()
  const t = (key: string) => translate(key, localeStore.currentLocale)

  const closeCheckout = () => {
    if (typeof window !== 'undefined' && window.Paddle?.Checkout?.close) {
      window.Paddle.Checkout.close()
    }
    activeCheckout = null
    loading.value = false
  }

  const checkout = async (
    items: CartCheckoutItemRequest[],
    email: string,
    onSuccess?: () => void,
    options: CartCheckoutOptions = {}
  ) => {
    if (loading.value) return
    if (!items.length) {
      ElMessage.warning(t('cart.error.empty'))
      return
    }
    const checkoutEmail = email.trim().toLowerCase()
    if (!checkoutEmail) {
      ElMessage.warning(t('cart.error.emailRequired'))
      return
    }
    loading.value = true
    try {
      await loadPaddle()
      const checkoutData = await createCartCheckout({ items, email: checkoutEmail, emailSession: options.emailSession })
      activeCheckout = {
        transactionId: checkoutData.transactionId,
        onSuccess,
        setLoading: (value: boolean) => {
          loading.value = value
        },
      }
      const checkoutOptions: Record<string, any> = {
        transactionId: checkoutData.transactionId,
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
        activeCheckout = null
        loading.value = false
        return
      }
      const current = activeCheckout
      if (!current || current.transactionId !== checkoutData.transactionId) return
      initializePaddle(window.Paddle, async event => {
        if (activeCheckout !== current) return
        const transaction = event.data?.transaction_id || event.data?.transactionId
        if (transaction && transaction !== current.transactionId) return
        if (event.name === 'checkout.completed') {
          try {
            await purchaseCallback({ transaction_id: current.transactionId })
          } catch {
            console.warn('Payment completed but purchase sync failed')
          }
          if (activeCheckout !== current) return
          activeCheckout = null
          current.setLoading(false)
          current.onSuccess?.()
          window.location.href = '/payment/success'
        } else if (event.name === 'checkout.closed' || event.name === 'checkout.error') {
          current.setLoading(false)
          activeCheckout = null
        }
      })
      window.Paddle.Checkout.open(checkoutOptions)
    } catch (error: any) {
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
