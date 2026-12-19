export type Entry = 'self-fill' | 'management' | 'unmatched'

const bookmarks = new Set([
  '#/members',
  '#/organizations',
  '#/verification',
  '#/statistics',
  '#/settings/self-fill',
])

/** Classify the original hash. Never expose the original identifier or query. */
export function classifyEntry(hash: unknown): Entry {
  if (typeof hash !== 'string' || hash.length > 2048) return 'unmatched'
  for (const character of hash) {
    const code = character.charCodeAt(0)
    if (code < 32 || code === 127 || code === 8232 || code === 8233) return 'unmatched'
  }
  const query = hash.indexOf('?')
  const path = query < 0 ? hash : hash.slice(0, query)
  if (path === '#/self-fill') return 'self-fill'
  if (bookmarks.has(path) || /^#\/members\/[a-zA-Z0-9_-]{8,80}(?:\/history)?$/.test(path)) {
    return 'management'
  }
  return 'unmatched'
}
