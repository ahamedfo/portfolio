import test from 'node:test'
import assert from 'node:assert/strict'
import {
  PUBLIC_FEED_URL, PUBLIC_NOTEBOOK_ORIGIN, fetchPublicFeed,
  mergeDailyEntries, parsePublicFeed, publicPhotoUrl,
} from './public-daily-feed.mjs'

const note = (changes = {}) => ({
  id: 'a-real-thought', date: '2026-12-03', kind: 'learn', title: 'A useful question',
  summary: 'A short public summary.', detail: 'What I learned and what I will check next.',
  stage: 'note', tags: ['Agents'], links: [], featured: true, ...changes,
})
const feed = entries => ({ schemaVersion: 1, entries })
const photo = changes => ({
  src: `/public/photos/${'a'.repeat(64)}.jpg`, alt: 'A public notebook photo',
  caption: 'The image that belongs with this note.', width: 1200, height: 800, ...changes,
})
const response = (value, options = {}) => new Response(JSON.stringify(value), {
  headers: { 'content-type': 'application/json' }, ...options,
})

test('accepts the public contract, sorts real dates, and preserves the matching photo', () => {
  const older = note({ id: 'older-thought', date: '2026-12-02' })
  const latest = note({ image: photo(), links: [{ label: 'Source', url: 'https://sierra.ai/blog' }] })
  const parsed = parsePublicFeed(feed([older, latest]))
  assert.deepEqual(parsed, [latest, older])
  assert.equal(publicPhotoUrl(parsed[0].image.src), `${PUBLIC_NOTEBOOK_ORIGIN}${latest.image.src}`)
  assert.notEqual(parsed[0], latest)
  assert.deepEqual(parsePublicFeed(feed([])), [])
})

test('remote photos are pinned to a content-addressed PNG or JPG at the one public origin', () => {
  for (const src of [
    'https://other.example.org/photo.jpg', `${PUBLIC_NOTEBOOK_ORIGIN}${photo().src}`,
    '//other.example.org/photo.jpg', '/public/photos/../secret.jpg',
    `/public/photos/${'a'.repeat(64)}.svg`, `/public/photos/${'a'.repeat(64)}.jpg?token=secret`,
    `/public/photos/${'a'.repeat(64)}.jpg#fragment`, '/daily/old-photo.jpg',
  ]) {
    assert.equal(publicPhotoUrl(src), null)
    assert.throws(() => parsePublicFeed(feed([note({ image: photo({ src }) })])))
  }
  assert.equal(publicPhotoUrl(`/public/photos/${'b'.repeat(64)}.png`), `${PUBLIC_NOTEBOOK_ORIGIN}/public/photos/${'b'.repeat(64)}.png`)
})

test('rejects unexpected private fields throughout the response', () => {
  for (const value of [
    { ...feed([note()]), token: 'private' },
    feed([note({ approvalHash: 'private' })]),
    feed([note({ image: { ...photo(), privatePath: '/private/photo.jpg' } })]),
    feed([note({ links: [{ label: 'Source', url: 'https://sierra.ai', token: 'private' }] })]),
  ]) assert.throws(() => parsePublicFeed(value))
})

test('rejects invalid identifiers, dates, text, categories and photo dimensions', () => {
  for (const changes of [
    { id: 'not/a/slug' }, { date: '2026-02-30' }, { date: 'not-a-date' },
    { title: '<script>alert(1)</script>' }, { summary: 'A\nprivate line' },
    { title: 'x'.repeat(101) }, { detail: '' }, { kind: 'other' }, { stage: 'test' },
    { featured: 'true' }, { tags: ['Agents', 'Agents'] }, { image: photo({ width: 0 }) },
    { image: photo({ width: 8192, height: 8192 }) },
  ]) assert.throws(() => parsePublicFeed(feed([note(changes)])))
})

test('rejects unsafe or repeated evidence links', () => {
  for (const url of [
    'javascript:alert(1)', 'data:text/html,bad', 'http://sierra.ai',
    'https://user:password@sierra.ai', 'https://127.0.0.1/path', 'https://[::1]/',
    'https://service.internal/path', 'https://sierra.ai?access_token=secret',
  ]) assert.throws(() => parsePublicFeed(feed([note({ links: [{ label: 'Source', url }] })])))
  const link = { label: 'Source', url: 'https://sierra.ai/blog' }
  assert.throws(() => parsePublicFeed(feed([note({ links: [link, link] })])))
})

test('requires unique IDs and exactly one public highlight on each represented day', () => {
  assert.throws(() => parsePublicFeed(feed([note(), note()])))
  assert.throws(() => parsePublicFeed(feed([note(), note({ id: 'second-note' })])))
  assert.throws(() => parsePublicFeed(feed([note({ featured: false })])))
  assert.throws(() => parsePublicFeed(feed(Array(2001).fill(note()))))
  assert.equal(parsePublicFeed(feed([note(), note({ id: 'second-note', featured: false })])).length, 2)
})

test('merges public updates with fallback by ID and gives the public daily highlight priority', () => {
  const fallback = [note(), note({ id: 'static-only', date: '2026-12-02' })]
  const published = [
    note({ title: 'The published wording', featured: false }),
    note({ id: 'new-public-highlight', title: 'A new highlight' }),
    note({ id: 'newer-day', date: '2026-12-04' }),
  ]
  const original = structuredClone({ fallback, published })
  const merged = mergeDailyEntries(fallback, published)
  assert.deepEqual(merged.map(entry => entry.id), ['newer-day', 'a-real-thought', 'new-public-highlight', 'static-only'])
  assert.equal(merged.find(entry => entry.id === 'a-real-thought').title, 'The published wording')
  assert.equal(merged.filter(entry => entry.date === '2026-12-03' && entry.featured).length, 1)
  assert.equal(merged.find(entry => entry.id === 'new-public-highlight').featured, true)
  assert.deepEqual({ fallback, published }, original)
})

test('retains all static fallback notes when no public feed is available', () => {
  const fallback = [note({ id: 'unfeatured-static', featured: false }), note({ date: '2026-12-01' })]
  const merged = mergeDailyEntries(fallback, [])
  assert.equal(merged.length, 2)
  assert.ok(merged.every(entry => entry.featured))
})

test('fetches only the fixed public endpoint without credentials and passes cancellation', async () => {
  const controller = new AbortController()
  let request
  const entries = await fetchPublicFeed(controller.signal, async (url, options) => {
    request = { url, options }
    return response(feed([note()]))
  })
  assert.equal(entries.length, 1)
  assert.equal(request.url, PUBLIC_FEED_URL)
  assert.equal(request.options.credentials, 'omit')
  assert.equal(request.options.redirect, 'error')
  assert.equal(request.options.cache, 'no-store')
  assert.equal(request.options.signal, controller.signal)
  assert.equal(request.options.headers, undefined)
})

test('rejects HTTP failure, non-JSON, malformed JSON and invalid UTF-8 without partial entries', async () => {
  const badResponses = [
    response({ error: 'Unavailable' }, { status: 503 }),
    new Response('<html>bad</html>', { headers: { 'content-type': 'text/html' } }),
    new Response('{bad', { headers: { 'content-type': 'application/json' } }),
    new Response(new Uint8Array([0xff]), { headers: { 'content-type': 'application/json' } }),
    response(feed([note(), note({ id: 'bad-note', title: '<bad>' })])),
  ]
  for (const result of badResponses) await assert.rejects(fetchPublicFeed(new AbortController().signal, async () => result))
})

test('bounds both declared and streamed response sizes and cancels oversized bodies', async () => {
  await assert.rejects(fetchPublicFeed(new AbortController().signal, async () => response(feed([]), {
    headers: { 'content-type': 'application/json', 'content-length': '8000001' },
  })))
  let cancelled = false
  const body = new ReadableStream({
    start(controller) { controller.enqueue(new Uint8Array(8_000_001)) },
    cancel() { cancelled = true },
  })
  await assert.rejects(fetchPublicFeed(new AbortController().signal, async () => new Response(body, {
    headers: { 'content-type': 'application/json' },
  })))
  assert.equal(cancelled, true)
})
