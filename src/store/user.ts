import { isSupportedDevice } from '@/utils/deviceSearch'
import { defineStore } from 'pinia'
import { logout as logoutApi, updateUserInfo as updateUserInfoApi, getUserInfo as getUserInfoApi } from '@/api/auth'
import type { UserInfo } from '@/types'

// A route refresh can still be in flight when a subsequent edit is saved.
const latestRead = new WeakMap<object, symbol>()

export const useUserStore = defineStore('user', {
  state: () => ({
    token: '',
    userInfo: null as UserInfo | null
  }),
  actions: {
    async logout() {
      const token = this.token
      try {
        await logoutApi()
      } catch {
        // Local logout also works when the session has expired.
      }
      if (token !== this.token) return
      this.token = ''
      this.userInfo = null
      // 路由跳转请在组件中处理
    },
    async getUserInfo() {
      const token = this.token
      const request = Symbol()
      latestRead.set(this, request)
      try {
        const userInfo = await getUserInfoApi()
        if (token !== this.token || latestRead.get(this) !== request || !(Number(userInfo?.id) > 0)) return null
        if (userInfo.device && !isSupportedDevice(userInfo.device)) delete userInfo.device
        this.userInfo = userInfo
        return userInfo
      } catch {
        return null
      }
    },
    async updateUserInfo(payload: { username: string, nickname: string, avatar: string }) {
      const token = this.token
      const res: boolean = await updateUserInfoApi(payload)
      if (!res || token !== this.token) return false
      const refreshed = await this.getUserInfo()
      return !!refreshed && token === this.token
    }
  },
  persist: {
    key: 'wristo-user',
    afterHydrate: ({ store }) => {
      const info = store.userInfo
      if (info?.device && !isSupportedDevice(info.device)) delete info.device
    },
    storage: localStorage
  }
})
