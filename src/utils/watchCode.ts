// Keep leading zeros. Reject long values instead of silently submitting a truncated code.
export function pasteWatchCode(event: ClipboardEvent, accept: (digits: string) => void, invalid: () => void) {
  const text = event.clipboardData?.getData('text') || ''
  const digits = text.replace(/[\s-]/g, '')
  if (/^\d{6}$/.test(digits)) {
    event.preventDefault()
    accept(digits)
  } else if (text.length >= 6 || /\D/.test(text)) {
    event.preventDefault()
    invalid()
  }
}
