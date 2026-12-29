/** Only use public app-signing certificate fingerprints from Play Console, including rotation keys. */
export function androidLinks(config?: string) {
  if (!config?.trim()) return undefined
  const fingerprints = [...new Set(config.split(',').map(value => value.trim().toUpperCase()))]
  if (!fingerprints.every(value => /^(?:[A-F0-9]{2}:){31}[A-F0-9]{2}$/.test(value))) {
    throw new Error('Invalid WRISTO_PLAY_APP_SIGNING_SHA256. Expected comma-separated SHA-256 fingerprints from Play App Signing.')
  }
  return [{
    relation: ['delegate_permission/common.handle_all_urls'],
    target: {
      namespace: 'android_app',
      package_name: 'com.wristo.app',
      sha256_cert_fingerprints: fingerprints,
    },
  }]
}
