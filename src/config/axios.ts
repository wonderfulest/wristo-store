import { isInvalidWatchCode } from '@/utils/watchCode'
import { selectedDevice } from '@/composables/selectedDevice'
import axios, { type InternalAxiosRequestConfig } from 'axios'
import { ElMessage } from 'element-plus'
import { BizErrorCode } from '@/constant/errorCode'
import { useUserStore } from '@/store/user'
import { useLocaleStore } from '@/store/locale'
import type { ApiResponse } from '@/types'
import { redirectToSsoLogin } from '@/utils/ssoRedirect'
import { translate } from '@/i18n'

const instance = axios.create({
  baseURL: '/api', // 走 vite 代理
  withCredentials: true,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
    'X-Wristo-Activation-Platform': 'WRISTO_IO',
  }
})

// The exchange and staged profile requests may have a different bearer from
// the current user. Keep their owner separate from the credential being sent.
const owners = new WeakMap<InternalAxiosRequestConfig, string>()
const inlineErrors = new WeakSet<InternalAxiosRequestConfig>()
function superseded(config?: InternalAxiosRequestConfig) {
  return !!config && owners.has(config) && owners.get(config) !== (useUserStore().token || '')
}

instance.interceptors.request.use(config => {
  const userStore = useUserStore()
  const localeStore = useLocaleStore()
  const token = userStore.token
  owners.set(config, token || '')
  const path = config.url?.split('?')[0]
  if (path === '/public/sso/token' || path === '/v1/user/subscriptions/pause-with-reason'
      || (path === '/users/info' && config.headers.has('Authorization'))) {
    inlineErrors.add(config)
  }
  if (config.url === '/public/sso/token') {
    config.headers.delete('Authorization')
  } else if (token && !config.headers.has('Authorization')) {
    config.headers.Authorization = `Bearer ${token}`
  }
  config.headers['X-Lang'] = localeStore.currentLocale

  if (config.url === '/public/categories/all' || /^\/public\/products(\/|$)/.test(config.url || '')) {
    const deviceId = selectedDevice.value?.id ?? userStore.userInfo?.device?.id
    if (deviceId) config.params = { device: deviceId, ...config.params }
  }
  return config
}, undefined, { synchronous: true })

function isInlineWatchError(path: string | undefined, error: unknown) {
  return ['/trials/check-purchase', '/public/trials/v1/purchase', '/public/trials/v1/activate-purchase'].includes(path || '')
    && isInvalidWatchCode(error)
}

const ErrorCodesWithoutMessage: number[] = [
  BizErrorCode.INVALID_PAYMENT_CODE,
  BizErrorCode.ALREADY_PAID,
  BizErrorCode.TRIAL_PAYMENT_CODE_USED,
  BizErrorCode.TRIAL_PAYMENT_CODE_INVALID,
]

const localizeApiMessage = (message: string | undefined, fallback: string) => {
  if (!message) return fallback
  const localeStore = useLocaleStore()
  return translate(message, localeStore.currentLocale) || message
}

function expireSession(config: InternalAxiosRequestConfig) {
  const user = useUserStore()
  const path = config.url?.split('?')[0]
  if (!user.token || path?.startsWith('/public/') || path === '/auth/logout' ||
      config.headers.Authorization !== `Bearer ${user.token}`) return false
  user.token = ''
  user.userInfo = null
  ElMessage.error(localizeApiMessage('auth.expired', 'Please sign in again.'))
  redirectToSsoLogin('store', 1000, { isCurrent: () => !user.token })
  return true
}

instance.interceptors.response.use(
  (response) => {
    if (superseded(response.config)) return Promise.reject(new axios.CanceledError('Session changed'))
    const res: ApiResponse<any> = response.data
    if (res && res.code === BizErrorCode.SUCCESS) {
      return res.data
    }
    const path = response.config.url?.split('?')[0]
    // The profile endpoint also signals login expiry inside an HTTP 200.
    if (path === '/users/info' && res?.code === 401 && expireSession(response.config)) return Promise.reject(res)
    if (path !== '/auth/logout' && !isInlineWatchError(path, res) && !inlineErrors.has(response.config) && !ErrorCodesWithoutMessage.includes(res?.code)) {
      ElMessage.error(localizeApiMessage(res?.msg, 'Request failed'))
    }
    return Promise.reject(res ?? new Error('Missing API response'))
  },
  error => {
    if (axios.isCancel(error)) return Promise.reject(error)
    if (superseded(error.config)) return Promise.reject(new axios.CanceledError('Session changed'))
    if (error.config?.url === '/auth/logout') return Promise.reject(error)
    const status = error.response?.status
    if (status === 401 && error.config && expireSession(error.config)) return Promise.reject(error)
    if (inlineErrors.has(error.config) || isInlineWatchError(error.config?.url, error)) return Promise.reject(error)
    const fallback = status === 401 || status === 403 ? 'Permission denied' : 'Network error. Please try again later.'
    ElMessage.error(localizeApiMessage(error.response?.data?.msg, fallback))
    return Promise.reject(error)
  }
)


export default instance
