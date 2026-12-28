import instance from '@/config/axios'
import type { UserInfo } from '@/types'

export const logout = async () : Promise<string> => {
  return instance.post('/auth/logout')
}

export const getUserInfo = (token?: string) : Promise<UserInfo> => {
  return instance.get('/users/info?populate=roles,premium,subscription,devices',
    token ? { headers: { Authorization: `Bearer ${token}` } } : undefined)
}

export const updateUserInfo = (data: { username: string, nickname: string, avatar: string }): Promise<boolean> => {
  return instance.post('/users/update/my-info', data)
}

export const bindGoogle = (credential: string): Promise<boolean> => {
  return instance.post('/users/bind-google', { credential })
}

export const unbindGoogle = (): Promise<boolean> => {
  return instance.post('/users/unbind-google')
}

export interface AuthMe {
  providers: { apple?: boolean; google?: boolean }
}

export const getAuthMe = (): Promise<AuthMe> => {
  return instance.get('/auth/me')
}
