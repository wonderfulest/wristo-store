const returnKey = 'wristo:sso:return-path'
let pending: number | undefined

export function isSsoCallback(path: string) {
  return /\/auth\/callback\/?$/i.test(path)
}

function returnDestination(raw?: string | null) {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return
  const url = new URL(raw, window.location.origin)
  if (url.origin !== window.location.origin || isSsoCallback(url.pathname) ||
      url.pathname.startsWith('//') || /\/(login|register)\/?$/i.test(url.pathname)) return
  return url.pathname + url.search + url.hash
}

export function takeSsoReturnPath() {
  try {
    const saved = sessionStorage.getItem(returnKey)
    sessionStorage.removeItem(returnKey)
    return returnDestination(saved) || '/'
  } catch {
    return '/'
  }
}

function persistedToken() {
  try {
    return JSON.parse(localStorage.getItem('wristo-user') || 'null')?.token || ''
  } catch {
    return ''
  }
}

export function getSsoRedirectUri() {
  const configuredRedirectUri = import.meta.env.VITE_WRISTO_SSO_REDIRECT_URI
  if (configuredRedirectUri) {
    return configuredRedirectUri
  }
  return new URL('/auth/callback', window.location.origin).toString()
}

function getSsoLoginBaseUrl() {
  const configuredLoginUrl = import.meta.env.VITE_WRISTO_SSO_LOGIN_URL
  if (configuredLoginUrl && !configuredLoginUrl.startsWith('/')) {
    return configuredLoginUrl
  }
  if (window.location.hostname.endsWith('wristo.io')) {
    return 'https://sso.wristo.io/login'
  }
  return configuredLoginUrl || '/login'
}

function getSsoSignupBaseUrl() {
  const configuredSignupUrl = import.meta.env.VITE_WRISTO_SSO_SIGNUP_URL
  if (configuredSignupUrl && !configuredSignupUrl.startsWith('/')) {
    return configuredSignupUrl
  }
  if (window.location.hostname.endsWith('wristo.io')) {
    return 'https://sso.wristo.io/register'
  }
  return configuredSignupUrl || '/register'
}

export function buildSsoLoginUrl(client: string, options: Record<string, string> = {}) {
  const loginUrl = new URL(getSsoLoginBaseUrl(), window.location.origin)
  loginUrl.searchParams.set('client', client)
  loginUrl.searchParams.set('redirect_uri', getSsoRedirectUri())
  Object.entries(options).forEach(([key, value]) => {
    loginUrl.searchParams.set(key, value)
  })
  return loginUrl.toString()
}

export function buildSsoSignupUrl(client: string, options: Record<string, string> = {}) {
  const signupUrl = new URL(getSsoSignupBaseUrl(), window.location.origin)
  signupUrl.searchParams.set('client', client)
  signupUrl.searchParams.set('redirect_uri', getSsoRedirectUri())
  Object.entries(options).forEach(([key, value]) => {
    signupUrl.searchParams.set(key, value)
  })
  return signupUrl.toString()
}

export function redirectToSsoLogin(client: string, delay = 0,
  options: { returnPath?: string; isCurrent?: () => boolean } = {}) {
  if (options.isCurrent && !options.isCurrent()) return
  if (pending !== undefined) {
    if (delay) return
    window.clearTimeout(pending)
  }
  const startingToken = persistedToken()
  const currentPath = options.returnPath ?? `${window.location.pathname}${window.location.search}${window.location.hash}`
  pending = window.setTimeout(() => {
    pending = undefined
    if (options.isCurrent && !options.isCurrent()) return
    const active = persistedToken()
    if (active && active !== startingToken) return
    try {
      const destination = returnDestination(currentPath)
      if (destination) sessionStorage.setItem(returnKey, destination)
    } catch {
      // The callback defaults to the home page when storage is unavailable.
    }
    window.location.href = buildSsoLoginUrl(client)
  }, delay)
}
