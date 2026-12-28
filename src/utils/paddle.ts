import { trackPaddleEvent } from './paddleAnalytics'

const normalizeEnvValue = (value: unknown) => String(value || '').trim()

export const getPaddleClientToken = () => normalizeEnvValue(import.meta.env.VITE_WRISTO_PADDLE_CLIENT_TOKEN)

export const getPaddleEnvironment = () => normalizeEnvValue(import.meta.env.VITE_WRISTO_PADDLE_ENVIRONMENT)

let pendingScript: Promise<void> | undefined

export function loadPaddle(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('Window is not available'))
  if (window.Paddle) return Promise.resolve()
  if (!pendingScript) {
    pendingScript = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://cdn.paddle.com/paddle/v2/paddle.js'
      script.async = true
      script.onload = () => window.Paddle ? resolve() : reject(new Error('Paddle is unavailable'))
      script.onerror = () => reject(new Error('Paddle failed to load'))
      document.body.appendChild(script)
    }).finally(() => { pendingScript = undefined })
  }
  return pendingScript
}

export const initializePaddle = (
  paddle: any,
  eventCallback: (data: any) => void | Promise<void>,
  expectedTransaction?: string
) => {
  const token = getPaddleClientToken()
  if (!token) {
    throw new Error('Paddle client token is missing')
  }

  // Deliver events in SDK order, even when analytics for completion is slower than close.
  let queue = Promise.resolve()
  let completed = false
  const trackedCallback = (event: any) => {
    // A late event from a previous overlay must not consume this checkout's completion.
    const transaction = event.data?.transaction_id || event.data?.transactionId
    if (expectedTransaction && transaction && transaction !== expectedTransaction) return Promise.resolve()
    const task = queue.then(async () => {
      if (event.name === 'checkout.completed') {
        if (completed) return
        completed = true
      }
      try {
        await trackPaddleEvent(event)
      } catch {
        // A telemetry failure must not interrupt payment processing.
      }
      await eventCallback(event)
    })
    queue = task.catch(() => undefined)
    return task
  }
  if (paddle?.Initialized) {
    paddle.Update({ eventCallback: trackedCallback })
    return
  }
  const environment = getPaddleEnvironment()
  if (environment && paddle?.Environment?.set) {
    paddle.Environment.set(environment)
  }
  paddle.Initialize({ token, eventCallback: trackedCallback })
}
