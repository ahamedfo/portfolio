#!/usr/bin/env node
import { createHash, randomUUID } from 'node:crypto'
import * as fs from 'node:fs/promises'
import { isIP } from 'node:net'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ENTRY_KEYS = ['id', 'date', 'kind', 'title', 'summary', 'detail', 'stage', 'tags', 'links', 'featured']
const KINDS = new Set(['build', 'research', 'learn', 'publish'])
const STAGES = new Set(['note', 'prototype', 'pilot', 'production', 'released'])
const MAX_JSON_BYTES = 2_000_000

function check(condition, message) {
  if (!condition) throw new Error(message)
}

function fields(value, keys, label) {
  check(value !== null && typeof value === 'object' && !Array.isArray(value), `${label} must be an object`)
  const actual = Object.keys(value)
  check(actual.length === keys.length && actual.every(key => keys.includes(key)), `${label} has missing or unknown fields`)
}

function text(value, label, max) {
  check(typeof value === 'string' && value.length > 0 && value.length <= max, `${label} must contain 1-${max} characters`)
  check(value.trim() === value, `${label} must not have surrounding whitespace`)
  check(!/[\p{Cc}\p{Cf}<>`\u2013\u2014]/u.test(value), `${label} must be plain text without markup, control characters, or long dashes`)
  check(!/\$\(|\]\(|(?:https?|file|javascript|data|mailto):|(?:\/Users\/|\/home\/|\/private\/|\/tmp\/|~\/|[A-Za-z]:\\)/i.test(value), `${label} must not contain embedded links, code, or local paths`)
  return value
}

function validDate(value) {
  check(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value), 'date must use YYYY-MM-DD')
  check(!Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value, 'date must be a real calendar date')
  return value
}

function timestamp(value, label) {
  check(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value), `${label} must be an ISO UTC timestamp`)
  check(!Number.isNaN(Date.parse(value)) && new Date(value).toISOString() === value.replace(/Z$/, value.includes('.') ? 'Z' : '.000Z'), `${label} must be a real timestamp`)
}

function publicUrl(value) {
  check(typeof value === 'string' && value.length <= 1000 && !/[\s\\<>\p{Cc}\p{Cf}]/u.test(value), 'link URL is invalid')
  let url
  try { url = new URL(value) } catch { throw new Error('link URL must be absolute HTTPS') }
  check(url.protocol === 'https:' && !url.username && !url.password && (!url.port || url.port === '443'), 'links must use HTTPS without credentials or nonstandard ports')
  const host = url.hostname.toLowerCase().replace(/\.$/, '')
  check(host.includes('.') && !isIP(host.replace(/^\[|\]$/g, '')) && !host.startsWith('['), 'links must use a public domain name, not an IP or local host')
  check(!/(^|\.)(localhost|local|localdomain|lan|home|corp|intranet|internal|private|test|invalid|example|arpa|onion)$/.test(host), 'internal or local link hosts are not allowed')
  let decoded = `${url.pathname}${url.search}${url.hash}`
  try { for (let n = 0; n < 3; n++) decoded = decodeURIComponent(decoded) } catch { throw new Error('link URL has invalid encoding') }
  check(!/[\p{Cc}\p{Cf}\\]/u.test(decoded) && !/(?:\/Users\/|\/home\/|\/private\/|\/tmp\/|~\/|[A-Za-z]:\\)/i.test(decoded), 'link URL contains a local path or control character')
  check(![...url.searchParams.keys()].some(key => /^(?:access[_-]?token|token|api[_-]?key|auth|authorization|password|secret|session|signature)$/i.test(key)), 'link URL must not contain authentication parameters')
  return value
}

export function validateEntry(value) {
  fields(value, ENTRY_KEYS, 'entry')
  check(typeof value.id === 'string' && /^[a-z0-9][a-z0-9-]{2,79}$/.test(value.id), 'id must be a 3-80 character lowercase slug')
  validDate(value.date)
  check(KINDS.has(value.kind), 'kind is invalid')
  check(STAGES.has(value.stage), 'stage is invalid')
  check(typeof value.featured === 'boolean', 'featured must be a boolean')
  text(value.title, 'title', 100)
  text(value.summary, 'summary', 320)
  text(value.detail, 'detail', 1600)
  check(Array.isArray(value.tags) && value.tags.length <= 6, 'tags must be an array of at most 6 items')
  value.tags.forEach(tag => text(tag, 'tag', 32))
  check(new Set(value.tags.map(tag => tag.toLowerCase())).size === value.tags.length, 'tags must be unique')
  check(Array.isArray(value.links) && value.links.length <= 4, 'links must be an array of at most 4 items')
  value.links.forEach(link => {
    fields(link, ['label', 'url'], 'link')
    text(link.label, 'link label', 48)
    publicUrl(link.url)
  })
  check(new Set(value.links.map(link => link.url)).size === value.links.length, 'links must be unique')
  return Object.fromEntries(ENTRY_KEYS.map(key => [key, value[key]]))
}

export function validateFeed(value) {
  fields(value, ['schemaVersion', 'updatedAt', 'entries'], 'feed')
  check(value.schemaVersion === 1, 'feed schemaVersion must be 1')
  timestamp(value.updatedAt, 'updatedAt')
  check(Array.isArray(value.entries) && value.entries.length <= 2000, 'entries must be an array of at most 2000 items')
  const ids = new Set()
  const featuredDates = new Set()
  let previous = '9999-99-99'
  for (const item of value.entries) {
    validateEntry(item)
    check(!ids.has(item.id), 'feed entry IDs must be unique')
    ids.add(item.id)
    check(item.date <= previous, 'feed entries must be sorted newest date first')
    previous = item.date
    if (item.featured) {
      check(!featuredDates.has(item.date), 'only one featured entry is allowed per date')
      featuredDates.add(item.date)
    }
  }
  return value
}

function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (value !== null && typeof value === 'object') return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`
  return JSON.stringify(value)
}

export function entryHash(entry) {
  return createHash('sha256').update(canonical(validateEntry(entry))).digest('hex')
}

function inside(parent, child) {
  const relative = path.relative(parent, child)
  return relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative))
}

async function realDestination(target) {
  let current = path.resolve(target)
  const remainder = []
  for (;;) {
    try { return path.join(await fs.realpath(current), ...remainder.reverse()) }
    catch (error) {
      if (error.code !== 'ENOENT') throw error
      check(current !== path.dirname(current), 'could not resolve path')
      remainder.push(path.basename(current))
      current = path.dirname(current)
    }
  }
}

async function paths(privateDir, projectRoot) {
  check(typeof privateDir === 'string' && privateDir.length > 0, '--private-dir is required and must be outside the checkout')
  check(path.isAbsolute(privateDir), '--private-dir must be an absolute path')
  const root = await fs.realpath(projectRoot)
  const state = await realDestination(privateDir)
  check(!inside(root, state), 'private drafts and approvals must be outside the checkout')
  await fs.mkdir(state, { recursive: true, mode: 0o700 })
  for (const name of ['drafts', 'approvals']) {
    const location = await realDestination(path.join(state, name))
    check(inside(state, location), 'private state directories must not point outside the private directory')
    await fs.mkdir(location, { recursive: true, mode: 0o700 })
  }
  return { root, state }
}

async function readJson(filename) {
  const stat = await fs.lstat(filename)
  check(stat.isFile() && !stat.isSymbolicLink() && stat.size <= MAX_JSON_BYTES, 'JSON input must be a regular file under 2 MB')
  try { return JSON.parse(await fs.readFile(filename, 'utf8')) } catch (error) {
    if (error instanceof SyntaxError) throw new Error('invalid JSON input')
    throw error
  }
}

async function atomicJson(filename, value, mode) {
  const serialized = `${JSON.stringify(value, null, 2)}\n`
  check(Buffer.byteLength(serialized) <= MAX_JSON_BYTES, 'JSON output must remain under 2 MB')
  const temp = `${filename}.${randomUUID()}.tmp`
  try {
    const handle = await fs.open(temp, 'wx', mode)
    try { await handle.writeFile(serialized); await handle.sync() } finally { await handle.close() }
    await fs.rename(temp, filename)
  } finally { await fs.rm(temp, { force: true }) }
}

function draftPath(state, id, kind) {
  check(typeof id === 'string' && /^draft-[a-f0-9-]{36}$/.test(id), 'invalid draft ID')
  return path.join(state, kind, `${id}.json`)
}

async function readDraft(state, id) {
  const draft = await readJson(draftPath(state, id, 'drafts'))
  fields(draft, ['schemaVersion', 'draftId', 'createdAt', 'sha256', 'entry'], 'draft')
  check(draft.schemaVersion === 1 && draft.draftId === id, 'draft identity is invalid')
  timestamp(draft.createdAt, 'draft createdAt')
  check(draft.sha256 === entryHash(draft.entry), 'draft content was changed after proposal')
  return draft
}

export async function propose({ input, privateDir, projectRoot = PROJECT_ROOT }) {
  const entry = validateEntry(await readJson(input))
  const { state } = await paths(privateDir, projectRoot)
  const draftId = `draft-${randomUUID()}`
  const draft = { schemaVersion: 1, draftId, createdAt: new Date().toISOString(), sha256: entryHash(entry), entry }
  await atomicJson(draftPath(state, draftId, 'drafts'), draft, 0o600)
  return draft
}

export async function approve({ draftId, sha256, privateDir, projectRoot = PROJECT_ROOT }) {
  const { state } = await paths(privateDir, projectRoot)
  const draft = await readDraft(state, draftId)
  check(typeof sha256 === 'string' && /^[a-f0-9]{64}$/.test(sha256) && draft.sha256 === sha256, 'approval hash must match the exact reviewed entry')
  const approval = { schemaVersion: 1, draftId, sha256, approvedAt: new Date().toISOString() }
  await atomicJson(draftPath(state, draftId, 'approvals'), approval, 0o600)
  return approval
}

async function publicFeedPath(root, feed) {
  const contentRoot = await fs.realpath(path.join(root, 'content'))
  check(inside(root, contentRoot), 'public content directory must be inside the checkout')
  const filename = await realDestination(path.resolve(root, feed))
  const relative = path.relative(contentRoot, filename)
  check(inside(contentRoot, filename) && path.extname(filename) === '.json' && relative.split(path.sep).every(segment => !segment.startsWith('.')), 'public feed must be a JSON file inside the content directory')
  const parent = await fs.realpath(path.dirname(filename))
  check(inside(contentRoot, parent), 'public feed directory must be inside the content directory')
  return filename
}

export async function importDraft({ draftId, privateDir, feed = 'content/daily.json', projectRoot = PROJECT_ROOT }) {
  const { state, root } = await paths(privateDir, projectRoot)
  const draft = await readDraft(state, draftId)
  const approval = await readJson(draftPath(state, draftId, 'approvals'))
  fields(approval, ['schemaVersion', 'draftId', 'sha256', 'approvedAt'], 'approval')
  timestamp(approval.approvedAt, 'approvedAt')
  check(approval.schemaVersion === 1 && approval.draftId === draftId && approval.sha256 === draft.sha256, 'approval does not match the exact draft')
  const filename = await publicFeedPath(root, feed)
  const lock = `${filename}.lock`
  let handle
  try { handle = await fs.open(lock, 'wx', 0o600) } catch (error) {
    if (error.code === 'EEXIST') throw new Error('feed is locked by another import; retry after it finishes')
    throw error
  }
  try {
    let current
    try { current = validateFeed(await readJson(filename)) } catch (error) {
      if (error.code !== 'ENOENT') throw error
      current = { schemaVersion: 1, updatedAt: new Date().toISOString(), entries: [] }
    }
    const existing = current.entries.find(entry => entry.id === draft.entry.id)
    if (existing) {
      check(entryHash(existing) === draft.sha256, 'an entry with this ID already exists with different content; use a new ID or review an explicit edit')
      return { imported: false, id: existing.id, feed: filename }
    }
    const entries = [...current.entries, draft.entry].sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
    const next = validateFeed({ schemaVersion: 1, updatedAt: new Date().toISOString(), entries })
    await atomicJson(filename, next, 0o644)
    return { imported: true, id: draft.entry.id, feed: filename }
  } finally {
    await handle.close()
    await fs.rm(lock, { force: true })
  }
}

const HELP = `Local daily feed CLI. No network or model calls.

propose --input candidate.json --private-dir /absolute/private/path
approve --draft DRAFT_ID --sha256 REVIEWED_HASH --private-dir /absolute/private/path
import --draft DRAFT_ID --private-dir /absolute/private/path [--feed content/daily.json]
validate [--feed content/daily.json]

Review every word and link before approving. Import updates a local file only.
`

async function main(args) {
  const command = args.shift()
  if (!command || command === '--help' || command === 'help') { console.log(HELP); return }
  const permitted = {
    propose: ['input', 'private-dir'], approve: ['draft', 'sha256', 'private-dir'],
    import: ['draft', 'private-dir', 'feed'], validate: ['feed'],
  }[command]
  check(permitted, 'unknown command; use --help')
  const options = {}
  while (args.length) {
    const key = args.shift()
    check(key.startsWith('--') && permitted.includes(key.slice(2)) && !Object.hasOwn(options, key.slice(2)), 'unknown or repeated option')
    const value = args.shift()
    check(value && !value.startsWith('--'), `missing value for ${key}`)
    options[key.slice(2)] = value
  }
  let result
  const common = { privateDir: options['private-dir'], draftId: options.draft }
  if (command === 'propose') {
    check(options.input, '--input is required')
    result = await propose({ ...common, input: options.input })
  } else if (command === 'approve') result = await approve({ ...common, sha256: options.sha256 })
  else if (command === 'import') result = await importDraft({ ...common, feed: options.feed })
  else {
    validateFeed(await readJson(await publicFeedPath(PROJECT_ROOT, options.feed || 'content/daily.json')))
    result = { valid: true }
  }
  console.log(JSON.stringify(result, null, 2))
}

if (process.argv[1] && await fs.realpath(process.argv[1]).catch(() => '') === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch(error => { console.error(`Daily feed: ${error.message}`); process.exitCode = 1 })
}
