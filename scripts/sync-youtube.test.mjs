import assert from 'node:assert/strict'
import * as fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { feedUrl, fetchYouTubeFeed, parseYouTubeFeed, syncYouTube, validateSources, videoEntryId } from './sync-youtube.mjs'

const CHANNEL = 'UCzsTj4b5yrLbl8mlM_ipHBw'
const NOW = new Date('2026-12-04T18:00:00Z')
const SOURCE = { channelId: CHANNEL, sinceDate: '2026-12-03' }
const config = { schemaVersion: 1, youtube: SOURCE }
const VIDEO = 'AbCdEf_1234'
const OTHER = 'AbCdEf-1234'
const escape = value => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function video({ id = VIDEO, title = 'A new public video', published = '2026-12-03T18:00:00+00:00', channel = CHANNEL, url = `https://www.youtube.com/watch?v=${id}` } = {}) {
  return `<entry><id>yt:video:${id}</id><yt:videoId>${id}</yt:videoId><yt:channelId>${channel}</yt:channelId><title>${escape(title)}</title><link rel="alternate" href="${escape(url)}"/><published>${published}</published><media:group><media:description>Not imported or summarized.</media:description></media:group></entry>`
}

function xml(entries = [video()], channel = CHANNEL.slice(2)) {
  return `<?xml version="1.0" encoding="UTF-8"?><feed xmlns="http://www.w3.org/2005/Atom" xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/"><id>yt:channel:${channel}</id><yt:channelId>${channel}</yt:channelId><title>Public channel</title><link rel="alternate" href="https://www.youtube.com/channel/${CHANNEL}"/>${entries.join('')}</feed>`
}

const manualEntry = overrides => ({
  id: 'manual-learning', date: '2026-12-03', kind: 'learn', title: 'A manual learning note',
  summary: 'This wording was reviewed separately.', detail: 'Preserve my approved wording and links.',
  stage: 'note', tags: ['Learning'], links: [], featured: true, ...overrides,
})
const publicFeed = entries => ({ schemaVersion: 1, updatedAt: '2026-12-03T18:00:00Z', entries })

async function fixture(t, entries = [manualEntry()]) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'youtube-sync-'))
  t.after(() => fs.rm(root, { recursive: true, force: true }))
  await fs.mkdir(path.join(root, 'content'))
  await fs.writeFile(path.join(root, 'public-sources.json'), JSON.stringify(config))
  const filename = path.join(root, 'content', 'daily.json')
  await fs.writeFile(filename, JSON.stringify(publicFeed(entries)))
  const fetchImpl = async () => new Response(xml(), { status: 200 })
  return { projectRoot: root, filename, now: NOW, fetchImpl }
}

test('source configuration accepts only the verified channel and a real cutoff date', () => {
  assert.deepEqual(validateSources(config), SOURCE)
  for (const value of [
    { ...config, token: 'private' }, { schemaVersion: 2, youtube: SOURCE },
    { schemaVersion: 1, youtube: { ...SOURCE, channelId: 'another' } },
    { schemaVersion: 1, youtube: { ...SOURCE, sinceDate: '2026-02-30' } },
    { schemaVersion: 1, youtube: { ...SOURCE, feedUrl: 'https://localhost' } },
  ]) assert.throws(() => validateSources(value))
  assert.equal(feedUrl(), `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL}`)
  assert.throws(() => feedUrl('another'))
})

test('parses real YouTube channel root forms and creates deterministic public-only entries', () => {
  for (const channel of [CHANNEL, CHANNEL.slice(2)]) {
    const result = parseYouTubeFeed(xml([video({ title: 'Agents & evaluation' })], channel), SOURCE, NOW)
    assert.equal(result.received, 1)
    assert.equal(result.beforeSinceDate, 0)
    assert.deepEqual(result.entries, [{
      id: videoEntryId(VIDEO), date: '2026-12-03', kind: 'publish', title: 'Agents & evaluation',
      summary: 'Published a new video on YouTube.', detail: 'Watch the full video on my public YouTube channel.',
      stage: 'released', tags: ['YouTube'], links: [{ label: 'Watch video', url: `https://www.youtube.com/watch?v=${VIDEO}` }], featured: false,
    }])
  }
})

test('handles empty feeds and uses the New York publication date for the inclusive cutoff', () => {
  assert.deepEqual(parseYouTubeFeed(xml([]), SOURCE, NOW), { entries: [], received: 0, beforeSinceDate: 0 })
  const result = parseYouTubeFeed(xml([
    video({ published: '2026-12-03T01:00:00Z' }),
    video({ id: OTHER, published: '2026-12-03T05:00:00Z' }),
  ]), SOURCE, NOW)
  assert.equal(result.beforeSinceDate, 1)
  assert.deepEqual(result.entries.map(entry => entry.date), ['2026-12-03'])
})

test('normalizes public title typography without generating descriptions', () => {
  const result = parseYouTubeFeed(xml([video({ title: 'Agents \u2014 clear   checks' })]), SOURCE, NOW)
  assert.equal(result.entries[0].title, 'Agents - clear checks')
  assert.equal(result.entries[0].detail, 'Watch the full video on my public YouTube channel.')
})

test('decodes XML numeric references once before strict public-title validation', () => {
  const numeric = xml().replace('A new public video', 'A &#37; &#x25; B')
  assert.equal(parseYouTubeFeed(numeric, SOURCE, NOW).entries[0].title, 'A % % B')
  const literal = xml().replace('A new public video', 'A &amp;#37; B')
  assert.equal(parseYouTubeFeed(literal, SOURCE, NOW).entries[0].title, 'A &#37; B')
  assert.throws(() => parseYouTubeFeed(xml().replace('A new public video', '&#60;script&#62;'), SOURCE, NOW), /plain text/)
})

test('uses distinct stable lowercase IDs for case and underscore/hyphen variants', () => {
  const ids = [VIDEO, OTHER, VIDEO.toLowerCase()].map(videoEntryId)
  assert.equal(new Set(ids).size, 3)
  assert.ok(ids.every(id => /^[a-z0-9-]+$/.test(id) && id.startsWith('youtube-')))
  assert.equal(videoEntryId(VIDEO), videoEntryId(VIDEO))
  assert.throws(() => videoEntryId('../private'))
})

test('fails malformed XML, undeclared entities, DTDs, duplicate roots and invalid XML characters', () => {
  for (const input of [
    xml().replace('</entry>', ''), xml().replace('</feed>', '</wrong>'),
    xml().replace('A new public video', 'A &unknown; video'),
    `<!DOCTYPE feed [<!ENTITY x "private">]>${xml()}`,
    `${xml()}${xml()}`, '<html>Access denied</html>',
    xml().replace('Not imported', '\u0000Not imported'),
    xml().replace('A new public video', '&#0;'),
  ]) assert.throws(() => parseYouTubeFeed(input, SOURCE, NOW))
})

test('requires the Atom namespaces and exact verified root channel link', () => {
  for (const input of [
    xml([], 'different-channel'),
    xml().replace('http://www.w3.org/2005/Atom', 'https://example.com'),
    xml().replace(`https://www.youtube.com/channel/${CHANNEL}`, 'https://www.youtube.com/channel/wrong'),
  ]) assert.throws(() => parseYouTubeFeed(input, SOURCE, NOW))
})

test('rejects duplicate videos, wrong identity, cross-channel entries and noncanonical links', () => {
  for (const input of [
    xml([video(), video()]), xml([video({ channel: CHANNEL.slice(2) })]),
    xml().replace(`yt:video:${VIDEO}`, `yt:video:${OTHER}`),
    xml([video({ url: `https://www.youtube.com/watch?v=${OTHER}` })]),
    xml([video({ url: `https://evil.example/watch?v=${VIDEO}` })]),
    xml([video({ url: `https://www.youtube.com/watch?v=${VIDEO}&token=private` })]),
  ]) assert.throws(() => parseYouTubeFeed(input, SOURCE, NOW))
})

test('rejects invalid/future dates and unsafe or excessive public titles', () => {
  for (const change of [
    { published: '2026-02-30T18:00:00Z' }, { published: 'tomorrow' },
    { published: '2026-12-05T18:00:00Z' }, { title: '<script>bad</script>' },
    { title: 'Read https://example.com' }, { title: 'x'.repeat(101) }, { title: '' },
  ]) assert.throws(() => parseYouTubeFeed(xml([video(change)]), SOURCE, NOW))
})

test('fetches only the pinned endpoint with redirect rejection and a bounded timeout', async () => {
  let request
  const body = await fetchYouTubeFeed(feedUrl(), async (url, options) => {
    request = { url, options }
    return new Response(xml())
  })
  assert.equal(body, xml())
  assert.equal(request.url, feedUrl())
  assert.equal(request.options.redirect, 'error')
  assert.ok(request.options.signal instanceof AbortSignal)
  await assert.rejects(fetchYouTubeFeed('https://localhost'), /verified YouTube/)
})

test('fetch rejects HTTP errors, oversized bodies and invalid UTF-8', async () => {
  for (const response of [
    new Response('rate limited', { status: 429 }),
    new Response(xml(), { headers: { 'content-length': '1000001' } }),
    new Response('x'.repeat(1_000_001)),
    new Response(new Uint8Array([0xff, 0xfe])),
  ]) await assert.rejects(fetchYouTubeFeed(feedUrl(), async () => response))
})

test('dry-run reports planned additions without touching files or creating a lock', async t => {
  const f = await fixture(t)
  const before = await fs.readFile(f.filename, 'utf8')
  assert.deepEqual(await syncYouTube({ ...f, dryRun: true }), { dryRun: true, received: 1, beforeSinceDate: 0, added: 1, alreadyPresent: 0 })
  assert.equal(await fs.readFile(f.filename, 'utf8'), before)
  assert.deepEqual(await fs.readdir(path.dirname(f.filename)), ['daily.json'])
})

test('appends released publish entries, preserves manual content and remains idempotent', async t => {
  const f = await fixture(t)
  assert.equal((await syncYouTube(f)).added, 1)
  const firstBytes = await fs.readFile(f.filename, 'utf8')
  const first = JSON.parse(firstBytes)
  assert.deepEqual(first.entries.find(entry => entry.id === 'manual-learning'), manualEntry())
  assert.equal(first.entries.find(entry => entry.kind === 'publish').featured, false)
  assert.equal(first.updatedAt, NOW.toISOString())
  assert.equal((await syncYouTube(f)).alreadyPresent, 1)
  assert.equal(await fs.readFile(f.filename, 'utf8'), firstBytes)
})

test('a manually curated entry linking the same video wins over the automatic candidate', async t => {
  for (const url of [
    `https://www.youtube.com/watch?v=${VIDEO}`, `https://youtu.be/${VIDEO}`, `https://www.youtube.com/shorts/${VIDEO}`,
    `https://m.youtube.com/watch?v=${VIDEO}`, `https://www.youtube.com/live/${VIDEO}`, `https://www.youtube.com/embed/${VIDEO}`,
  ]) {
    const f = await fixture(t, [manualEntry({ links: [{ label: 'My video', url }] })])
    const before = await fs.readFile(f.filename, 'utf8')
    assert.equal((await syncYouTube(f)).added, 0)
    assert.equal(await fs.readFile(f.filename, 'utf8'), before)
  }
})

test('ID collisions fail atomically without replacing manually authored content', async t => {
  const f = await fixture(t, [manualEntry({ id: videoEntryId(VIDEO) })])
  const before = await fs.readFile(f.filename, 'utf8')
  await assert.rejects(syncYouTube(f), /collides with existing content/)
  assert.equal(await fs.readFile(f.filename, 'utf8'), before)
  assert.deepEqual(await fs.readdir(path.dirname(f.filename)), ['daily.json'])
})

test('appended entries are sorted newest first and old videos do not flood the feed', async t => {
  const f = await fixture(t)
  const fetchImpl = async () => new Response(xml([
    video({ published: '2026-12-02T18:00:00Z' }),
    video({ id: OTHER, published: '2026-12-04T15:00:00Z' }),
  ]))
  const report = await syncYouTube({ ...f, fetchImpl })
  assert.equal(report.beforeSinceDate, 1)
  assert.equal(report.added, 1)
  assert.deepEqual(JSON.parse(await fs.readFile(f.filename, 'utf8')).entries.map(entry => entry.date), ['2026-12-04', '2026-12-03'])
})

test('network failures, malformed XML and invalid current content leave the last-good feed unchanged', async t => {
  const f = await fixture(t)
  const before = await fs.readFile(f.filename, 'utf8')
  for (const fetchImpl of [
    async () => { throw new Error('network unavailable') },
    async () => new Response('<feed><entry></feed>'),
    async () => new Response(xml([video({ title: '<script>bad</script>' })])),
  ]) {
    await assert.rejects(syncYouTube({ ...f, fetchImpl }))
    assert.equal(await fs.readFile(f.filename, 'utf8'), before)
  }
  await fs.writeFile(f.filename, JSON.stringify({ ...publicFeed([]), transcript: 'private' }))
  const invalid = await fs.readFile(f.filename, 'utf8')
  await assert.rejects(syncYouTube(f), /unknown fields/)
  assert.equal(await fs.readFile(f.filename, 'utf8'), invalid)
})

test('uses the existing daily-feed lock and refuses symlinked feed files', async t => {
  const f = await fixture(t)
  await fs.writeFile(`${f.filename}.lock`, '')
  await assert.rejects(syncYouTube(f), /locked by another import/)
  await fs.rm(`${f.filename}.lock`)
  const target = path.join(f.projectRoot, 'other.json')
  await fs.rename(f.filename, target)
  await fs.symlink(target, f.filename)
  await assert.rejects(syncYouTube(f), /regular file/)
})

test('an empty or entirely old feed does not rewrite the public snapshot', async t => {
  const f = await fixture(t)
  const before = await fs.readFile(f.filename, 'utf8')
  for (const body of [xml([]), xml([video({ published: '2026-11-30T18:00:00Z' })])]) {
    const report = await syncYouTube({ ...f, fetchImpl: async () => new Response(body) })
    assert.equal(report.added, 0)
    assert.equal(await fs.readFile(f.filename, 'utf8'), before)
  }
})
