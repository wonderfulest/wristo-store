// Keep leading zeros. Reject long values instead of silently submitting a truncated code.
export function parseWatchCode(value: unknown): string {
  if (typeof value !== 'string') return ''
  const digits = value.replace(/[\s-]/g, '')
  return /^\d{6}$/.test(digits) ? digits : ''
}

export function pasteWatchCode(event: ClipboardEvent, accept: (digits: string) => void, invalid: () => void) {
  const text = event.clipboardData?.getData('text') || ''
  const digits = parseWatchCode(text)
  if (digits) {
    event.preventDefault()
    accept(digits)
    return
  }
  // A partial paste can overflow the field even when the clipboard has fewer than six digits.
  const input = event.currentTarget as HTMLInputElement | null
  const selected = (input?.selectionEnd ?? 0) - (input?.selectionStart ?? 0)
  const remaining = (input?.value.length ?? 0) - selected
  if (/\D/.test(text) || remaining + text.length > 6) {
    event.preventDefault()
    invalid()
  }
}

export function isInvalidWatchCode(error: unknown): boolean {
  const failure = error as { code?: unknown; response?: { data?: { code?: unknown } } } | null
  const code = Number(failure?.response?.data?.code ?? failure?.code)
  return [1001, 1011, 1012, 1013, 1014, 1015].includes(code)
}
