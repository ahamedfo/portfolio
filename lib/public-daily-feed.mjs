export const PUBLIC_NOTEBOOK_ORIGIN = 'https://ahamed-studio-capture.wiggly-mint-1802.chatgpt.site'
export const PUBLIC_FEED_URL = `${PUBLIC_NOTEBOOK_ORIGIN}/public/feed.json`

const MAX_FEED_BYTES = 8_000_000
const PHOTO_PATH = /^\/public\/photos\/[a-f0-9]{64}\.(?:png|jpg)$/
const ENTRY_FIELDS = ['id', 'date', 'kind', 'title', 'summary', 'detail', 'stage', 'tags', 'links', 'featured']

function check(condition, message) {
  if (!condition) throw new Error(message)
}

function fields(value, required, optional = []) {
  check(value !== null && typeof value === 'object' && !Array.isArray(value), 'Expected an object')
  check(required.every(key => Object.hasOwn(value, key)) &&
    Object.keys(value).every(key => required.includes(key) || optional.includes(key)), 'Unexpected notebook fields')
}

function plainText(value, max) {
  check(typeof value === 'string' && value.length > 0 && value.length <= max && value.trim() === value &&
    !/[<>\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069\u2013\u2014]/u.test(value), 'Invalid notebook text')
  return value
}

function publicLink(value) {
  check(typeof value === 'string' && value.length <= 2048 && !/[\s\\<>\u0000-\u001f\u007f]/u.test(value), 'Invalid notebook link')
  const url = new URL(value)
  const host = url.hostname.toLowerCase().replace(/\.$/, '')
  check(url.protocol === 'https:' && !url.username && !url.password && !url.port && host.includes('.') &&
    !host.startsWith('[') && !/^[\d.]+$/.test(host) &&
    !/(^|\.)(localhost|local|localdomain|lan|home|corp|intranet|internal|private|test|invalid|example|arpa|onion)$/.test(host) &&
    ![...url.searchParams.keys()].some(key => /token|secret|password|credential|authorization|api.?key|signature/i.test(key)), 'Unsafe notebook link')
  return value
}

/** Only content-addressed photos served by the public notebook can be remote. */
export function publicPhotoUrl(path) {
  return typeof path === 'string' && PHOTO_PATH.test(path) ? `${PUBLIC_NOTEBOOK_ORIGIN}${path}` : null
}

function image(value) {
  fields(value, ['src', 'alt', 'caption', 'width', 'height'])
  check(publicPhotoUrl(value.src) !== null, 'Invalid public photo path')
  for (const dimension of ['width', 'height']) {
    check(Number.isInteger(value[dimension]) && value[dimension] >= 1 && value[dimension] <= 8192, 'Invalid photo dimensions')
  }
  check(value.width * value.height <= 36_000_000, 'Public photo is too large')
  return {
    src: value.src,
    alt: plainText(value.alt, 180),
    caption: plainText(value.caption, 240),
    width: value.width,
    height: value.height,
  }
}

function entry(value) {
  fields(value, ENTRY_FIELDS, ['image'])
  check(typeof value.id === 'string' && value.id.length >= 3 && value.id.length <= 80 &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.id), 'Invalid notebook ID')
  check(typeof value.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.date), 'Invalid notebook date')
  const date = new Date(`${value.date}T00:00:00Z`)
  check(Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value.date, 'Invalid calendar date')
  check(['build', 'research', 'learn', 'publish'].includes(value.kind) &&
    ['note', 'prototype', 'pilot', 'production', 'released'].includes(value.stage) &&
    typeof value.featured === 'boolean', 'Invalid notebook category')
  check(Array.isArray(value.tags) && value.tags.length <= 6 && new Set(value.tags).size === value.tags.length, 'Invalid notebook tags')
  check(Array.isArray(value.links) && value.links.length <= 4, 'Invalid notebook links')
  const links = value.links.map(link => {
    fields(link, ['label', 'url'])
    return { label: plainText(link.label, 48), url: publicLink(link.url) }
  })
  check(new Set(links.map(link => link.url)).size === links.length, 'Duplicate notebook links')
  return {
    id: value.id,
    date: value.date,
    kind: value.kind,
    title: plainText(value.title, 100),
    summary: plainText(value.summary, 320),
    detail: plainText(value.detail, 1600),
    stage: value.stage,
    tags: value.tags.map(tag => plainText(tag, 32)),
    links,
    featured: value.featured,
    ...(Object.hasOwn(value, 'image') ? { image: image(value.image) } : {}),
  }
}

/** Reject the whole response on contract failure; the UI keeps its last good feed. */
export function parsePublicFeed(value) {
  fields(value, ['schemaVersion', 'entries'])
  check(value.schemaVersion === 1 && Array.isArray(value.entries) && value.entries.length <= 2000, 'Invalid public notebook')
  const entries = value.entries.map(entry)
  const ids = new Set()
  const dates = new Set()
  const featuredDates = new Set()
  for (const note of entries) {
    check(!ids.has(note.id), 'Duplicate notebook ID')
    ids.add(note.id)
    dates.add(note.date)
    if (note.featured) {
      check(!featuredDates.has(note.date), 'Duplicate daily highlight')
      featuredDates.add(note.date)
    }
  }
  check(featuredDates.size === dates.size, 'Missing daily highlight')
  return entries.sort((left, right) => right.date.localeCompare(left.date))
}

/** Published records win ID collisions and choose that day's highlighted note. */
export function mergeDailyEntries(fallback, published) {
  const publishedIds = new Set(published.map(note => note.id))
  const entries = [...published, ...fallback.filter(note => !publishedIds.has(note.id))]
    .sort((left, right) => right.date.localeCompare(left.date))
  const highlights = new Map()
  for (const note of entries) {
    if (note.featured && !highlights.has(note.date)) highlights.set(note.date, note.id)
  }
  for (const note of entries) {
    if (!highlights.has(note.date)) highlights.set(note.date, note.id)
  }
  return entries.map(note => ({ ...note, featured: highlights.get(note.date) === note.id }))
}

export async function fetchPublicFeed(signal, fetcher = fetch) {
  const response = await fetcher(PUBLIC_FEED_URL, {
    signal, method: 'GET', credentials: 'omit', mode: 'cors', cache: 'no-store', redirect: 'error',
  })
  check(response.ok && /^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') ?? ''), 'Public notebook is unavailable')
  const declared = response.headers.get('content-length')
  check(!declared || (/^\d+$/.test(declared) && Number(declared) <= MAX_FEED_BYTES), 'Public notebook is too large')
  check(response.body, 'Public notebook response is empty')
  const reader = response.body.getReader()
  const chunks = []
  let length = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      length += value.byteLength
      check(length <= MAX_FEED_BYTES, 'Public notebook is too large')
      chunks.push(value)
    }
  } finally {
    await reader.cancel()
    reader.releaseLock()
  }
  const bytes = new Uint8Array(length)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.length
  }
  return parsePublicFeed(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)))
}
