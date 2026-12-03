#!/usr/bin/env node
import { createHash, randomUUID } from 'node:crypto'
import * as fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { XMLParser, XMLValidator } from 'fast-xml-parser'
import { validateEntry, validateFeed } from './daily-feed.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CHANNEL_ID = 'UCzsTj4b5yrLbl8mlM_ipHBw'
const MAX_XML_BYTES = 1_000_000
const MAX_JSON_BYTES = 2_000_000
const asArray = value => value === undefined ? [] : Array.isArray(value) ? value : [value]

function check(condition, message) {
  if (!condition) throw new Error(message)
}

function exactFields(value, fields, label) {
  check(value !== null && typeof value === 'object' && !Array.isArray(value), `${label} must be an object`)
  const keys = Object.keys(value)
  check(keys.length === fields.length && keys.every(key => fields.includes(key)), `${label} has missing or unknown fields`)
}

function calendarDate(value) {
  check(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value), 'sinceDate must use YYYY-MM-DD')
  check(!Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value, 'sinceDate must be a real date')
}

export function validateSources(value) {
  exactFields(value, ['schemaVersion', 'youtube'], 'sources')
  check(value.schemaVersion === 1, 'sources schemaVersion must be 1')
  exactFields(value.youtube, ['channelId', 'sinceDate'], 'YouTube source')
  check(value.youtube.channelId === CHANNEL_ID, 'YouTube source must use the verified channel')
  calendarDate(value.youtube.sinceDate)
  return value.youtube
}

export function feedUrl(channelId = CHANNEL_ID) {
  check(channelId === CHANNEL_ID, 'only the verified YouTube channel can be fetched')
  return `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`
}

export function videoEntryId(videoId) {
  check(typeof videoId === 'string' && /^[A-Za-z0-9_-]{11}$/.test(videoId), 'invalid YouTube video ID')
  const slug = videoId.toLowerCase().replace(/_/g, '-')
  const identity = createHash('sha256').update(videoId).digest('hex').slice(0, 12)
  return `youtube-${slug}-${identity}`
}

function publishedDate(value, now) {
  check(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value), 'video published time must be an ISO timestamp')
  calendarDate(value.slice(0, 10))
  const instant = Date.parse(value)
  check(Number.isFinite(instant) && instant <= now.getTime(), 'video published time is invalid or in the future')
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date(instant)).map(part => [part.type, part.value]))
  return `${parts.year}-${parts.month}-${parts.day}`
}

function publicTitle(value) {
  check(typeof value === 'string' && value.trim().length > 0, 'video title must be text')
  // Normalize typography only. No description or claim about the video is generated.
  return value.replace(/[\u2013\u2014]/g, '-').replace(/\s+/g, ' ').trim()
}

function validateXml(xml) {
  check(!/<!DOCTYPE|<!ENTITY/i.test(xml), 'YouTube XML must not contain DTDs or entity declarations')
  check(XMLValidator.validate(xml, { allowBooleanAttributes: false }) === true, 'YouTube returned malformed XML')
  const validChar = code => code === 9 || code === 10 || code === 13 || (code >= 0x20 && code <= 0xd7ff) || (code >= 0xe000 && code <= 0xfffd) || (code >= 0x10000 && code <= 0x10ffff)
  check([...xml].every(char => validChar(char.codePointAt(0))), 'YouTube XML contains invalid characters')
  // XMLValidator checks structure but accepts undeclared entities. Check those separately.
  const entityText = xml.replace(/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>/g, '')
  for (const [, entity] of entityText.matchAll(/&([^;]*);/g)) {
    if (['amp', 'lt', 'gt', 'quot', 'apos'].includes(entity)) continue
    const code = /^#x[0-9a-fA-F]+$/.test(entity) ? Number.parseInt(entity.slice(2), 16) : /^#\d+$/.test(entity) ? Number(entity.slice(1)) : NaN
    check(validChar(code), 'YouTube XML contains an undeclared or invalid entity')
  }
}

export function parseYouTubeFeed(xml, source, now = new Date()) {
  validateSources({ schemaVersion: 1, youtube: source })
  check(now instanceof Date && Number.isFinite(now.getTime()), 'now must be a valid Date')
  check(typeof xml === 'string' && Buffer.byteLength(xml) <= MAX_XML_BYTES, 'YouTube XML must be text under 1 MB')
  validateXml(xml)
  const parsed = new XMLParser({
    ignoreAttributes: false, parseTagValue: false, parseAttributeValue: false,
    trimValues: false, ignoreDeclaration: true, htmlEntities: true,
  }).parse(xml)
  exactFields(parsed, ['feed'], 'Atom document')
  const atom = parsed.feed
  check(atom && typeof atom === 'object' && !Array.isArray(atom), 'YouTube XML must contain one Atom feed')
  check(atom['@_xmlns'] === 'http://www.w3.org/2005/Atom' && atom['@_xmlns:yt'] === 'http://www.youtube.com/xml/schemas/2015', 'YouTube feed namespaces are invalid')
  check([CHANNEL_ID, CHANNEL_ID.slice(2)].includes(atom['yt:channelId']) && atom.id === `yt:channel:${atom['yt:channelId']}`, 'YouTube feed does not belong to the verified channel')
  const channelLinks = asArray(atom.link).filter(link => link?.['@_rel'] === 'alternate')
  check(channelLinks.length === 1 && channelLinks[0]['@_href'] === `https://www.youtube.com/channel/${CHANNEL_ID}`, 'YouTube feed canonical channel link is invalid')
  const rawEntries = asArray(atom.entry)
  check(rawEntries.length <= 100, 'YouTube feed contains too many entries')
  const seen = new Set()
  const entries = []
  let beforeSinceDate = 0
  for (const item of rawEntries) {
    check(item && typeof item === 'object' && !Array.isArray(item), 'YouTube entry must be an object')
    const videoId = item['yt:videoId']
    const id = videoEntryId(videoId)
    check(item.id === `yt:video:${videoId}` && item['yt:channelId'] === CHANNEL_ID, 'video identity or channel does not match the feed')
    check(!seen.has(videoId), 'YouTube feed contains duplicate video IDs')
    seen.add(videoId)
    const url = `https://www.youtube.com/watch?v=${videoId}`
    const alternate = asArray(item.link).filter(link => link?.['@_rel'] === 'alternate')
    check(alternate.length === 1 && alternate[0]['@_href'] === url, 'video link must match its canonical YouTube identity')
    const date = publishedDate(item.published, now)
    if (date < source.sinceDate) { beforeSinceDate++; continue }
    entries.push(validateEntry({
      id, date, kind: 'publish', title: publicTitle(item.title),
      summary: 'Published a new video on YouTube.',
      detail: 'Watch the full video on my public YouTube channel.',
      stage: 'released', tags: ['YouTube'], links: [{ label: 'Watch video', url }], featured: false,
    }))
  }
  return { entries, received: rawEntries.length, beforeSinceDate }
}

export async function fetchYouTubeFeed(url, fetchImpl = fetch) {
  check(url === feedUrl(), 'only the verified YouTube RSS endpoint can be fetched')
  const response = await fetchImpl(url, {
    redirect: 'error', signal: AbortSignal.timeout(15_000),
    headers: { Accept: 'application/atom+xml, application/xml, text/xml' },
  })
  check(response.ok, `YouTube feed fetch failed with HTTP ${response.status}`)
  const declaredSize = response.headers.get('content-length')
  check(!declaredSize || (Number.isFinite(Number(declaredSize)) && Number(declaredSize) <= MAX_XML_BYTES), 'YouTube feed exceeds the 1 MB limit')
  check(response.body, 'YouTube feed response is empty')
  const reader = response.body.getReader()
  const chunks = []
  let total = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      check(total <= MAX_XML_BYTES, 'YouTube feed exceeds the 1 MB limit')
      chunks.push(Buffer.from(value))
    }
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks))
}

async function readJson(filename, maxBytes = MAX_JSON_BYTES) {
  const stat = await fs.lstat(filename)
  check(stat.isFile() && !stat.isSymbolicLink() && stat.size <= maxBytes, 'JSON input must be a regular file within its size limit')
  return JSON.parse(await fs.readFile(filename, 'utf8'))
}

async function currentFeed(filename, now) {
  try { return validateFeed(await readJson(filename)) } catch (error) {
    if (error.code !== 'ENOENT') throw error
    return { schemaVersion: 1, updatedAt: now.toISOString(), entries: [] }
  }
}

function linkedVideoId(entry) {
  return entry.links.flatMap(link => {
    const url = new URL(link.url)
    if (url.hostname === 'youtu.be') return [url.pathname.slice(1)]
    if (!['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname)) return []
    if (url.pathname === '/watch') return [url.searchParams.get('v')]
    const embedded = /^\/(?:shorts|live|embed)\/([A-Za-z0-9_-]{11})\/?$/.exec(url.pathname)
    if (embedded) return [embedded[1]]
    return []
  }).filter(value => typeof value === 'string' && /^[A-Za-z0-9_-]{11}$/.test(value))
}

function merge(current, candidates, now) {
  const knownVideos = new Set(current.entries.flatMap(linkedVideoId))
  const byId = new Map(current.entries.map(entry => [entry.id, entry]))
  const additions = []
  let alreadyPresent = 0
  for (const candidate of candidates) {
    const videoId = linkedVideoId(candidate)[0]
    const collision = byId.get(candidate.id)
    check(!collision || linkedVideoId(collision).includes(videoId), 'YouTube entry ID collides with existing content; no entries were changed')
    if (knownVideos.has(videoId)) { alreadyPresent++; continue }
    additions.push(candidate)
    knownVideos.add(videoId)
    byId.set(candidate.id, candidate)
  }
  if (!additions.length) return { next: current, added: 0, alreadyPresent }
  const entries = [...current.entries, ...additions].sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
  return { next: validateFeed({ schemaVersion: 1, updatedAt: now.toISOString(), entries }), added: additions.length, alreadyPresent }
}

async function atomicFeed(filename, value) {
  const serialized = `${JSON.stringify(value, null, 2)}\n`
  check(Buffer.byteLength(serialized) <= MAX_JSON_BYTES, 'public feed must remain under 2 MB')
  const temp = `${filename}.${randomUUID()}.tmp`
  try {
    const handle = await fs.open(temp, 'wx', 0o644)
    try { await handle.writeFile(serialized); await handle.sync() } finally { await handle.close() }
    await fs.rename(temp, filename)
  } finally { await fs.rm(temp, { force: true }) }
}

export async function syncYouTube({ projectRoot = ROOT, dryRun = false, fetchImpl = fetch, now = new Date() } = {}) {
  check(typeof dryRun === 'boolean' && now instanceof Date && Number.isFinite(now.getTime()), 'invalid sync options')
  const root = await fs.realpath(projectRoot)
  const content = await fs.realpath(path.join(root, 'content'))
  const relative = path.relative(root, content)
  check(relative && !relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative), 'content directory must stay inside the checkout')
  const source = validateSources(await readJson(path.join(root, 'public-sources.json'), 16_000))
  const filename = path.join(content, 'daily.json')
  const parsed = parseYouTubeFeed(await fetchYouTubeFeed(feedUrl(source.channelId), fetchImpl), source, now)
  const report = result => ({ dryRun, received: parsed.received, beforeSinceDate: parsed.beforeSinceDate, added: result.added, alreadyPresent: result.alreadyPresent })
  if (dryRun) return report(merge(await currentFeed(filename, now), parsed.entries, now))
  const lock = `${filename}.lock`
  let handle
  try { handle = await fs.open(lock, 'wx', 0o600) } catch (error) {
    if (error.code === 'EEXIST') throw new Error('feed is locked by another import; retry after it finishes')
    throw error
  }
  try {
    const result = merge(await currentFeed(filename, now), parsed.entries, now)
    if (result.added) await atomicFeed(filename, result.next)
    return report(result)
  } finally {
    await handle.close()
    await fs.rm(lock, { force: true })
  }
}

async function main(args) {
  if (args.length === 1 && args[0] === '--help') {
    console.log('Sync new public videos from the verified YouTube channel into content/daily.json.\nUsage: node scripts/sync-youtube.mjs [--dry-run]\nNo model calls, account access, commits, or deployments.')
    return
  }
  check(args.length === 0 || (args.length === 1 && args[0] === '--dry-run'), 'only --dry-run or --help is supported')
  console.log(JSON.stringify(await syncYouTube({ dryRun: args.includes('--dry-run') }), null, 2))
}

if (process.argv[1] && await fs.realpath(process.argv[1]).catch(() => '') === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch(error => { console.error(`YouTube sync: ${error.message}`); process.exitCode = 1 })
}
