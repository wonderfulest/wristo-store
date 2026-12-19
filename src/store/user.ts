import { defineStore } from 'pinia'
import { logout as logoutApi, updateUserInfo as updateUserInfoApi, getUserInfo as getUserInfoApi } from '@/api/auth'
import { type UserInfo, type Subscription } from '@/types'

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
    setUserInfo(userInfo: UserInfo) {
      this.userInfo = userInfo
    },
    setSubscriptionInfo(subscription: Subscription | undefined) {
      if (this.userInfo) {
        this.userInfo.subscription = subscription
      }
    },
    async getUserInfo() {
      const token = this.token
      try {
        const userInfo = await getUserInfoApi()
        if (token !== this.token) return null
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
      await this.getUserInfo()
      return res
    }
  },
  persist: {
    key: 'wristo-user',
    storage: localStorage
  }
})
