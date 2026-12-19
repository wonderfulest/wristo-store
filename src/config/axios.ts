import { selectedDevice } from '@/composables/selectedDevice'
import axios from 'axios'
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

// 请求拦截器
instance.interceptors.request.use(config => {
  const userStore = useUserStore()
  const localeStore = useLocaleStore()
  const token = userStore.token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  config.headers['X-Lang'] = localeStore.currentLocale

  if (config.url === '/public/categories/all' || /^\/public\/products(\/|$)/.test(config.url || '')) {
    const deviceId = selectedDevice.value?.id ?? userStore.userInfo?.device?.id
    if (deviceId) config.params = { device: deviceId, ...config.params }
  }
  return config
})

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

// 响应拦截器
instance.interceptors.response.use(
  (response) => {
    const res: ApiResponse<any> = response.data
    if (res.code === BizErrorCode.SUCCESS) {
      // 当成功返回时，返回 ApiResponse.data
      return res.data
    } else {
      if (!ErrorCodesWithoutMessage.includes(res.code)) {
        ElMessage.error(localizeApiMessage(res.msg, 'Request failed'))
      }
      // 当存在异常时，返回 ApiResponse
      return Promise.reject(res)
    }
  },
  error => {
    const reqUrl: string = error.config?.url || ''
    const isPublicApi = reqUrl.includes('/public/')
    const status = error.response?.status
    if (status === 401 || status === 403) {
      if (isPublicApi || status === 403) {
        // 对公开接口不做登录重定向，仅提示错误
        const msg = localizeApiMessage(error.response?.data?.msg, 'Permission denied')
        ElMessage.error(msg)
      } else {
        const userStore = useUserStore()
        const sent = error.config?.headers?.Authorization
        if (sent !== (userStore.token ? `Bearer ${userStore.token}` : undefined)) return Promise.reject(error)
        userStore.token = ''
        userStore.userInfo = null
        ElMessage.error('登录已过期，请重新登录')
        redirectToSsoLogin('store', 1000)
      }
    } else {
      const msg = localizeApiMessage(error.response?.data?.msg, 'Network error. Please try again later.')
      ElMessage.error(msg)
    }
    return Promise.reject(error)
  }
)


export default instance
