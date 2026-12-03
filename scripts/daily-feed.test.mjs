import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import * as fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { approve, entryHash, importDraft, propose, validateEntry, validateFeed } from './daily-feed.mjs'

const run = promisify(execFile)
const entry = (overrides = {}) => ({
  id: 'daily-example', date: '2026-12-03', kind: 'build',
  title: 'A clearer evaluation loop',
  summary: 'Built a local prototype that compares outputs with a small reference set.',
  detail: 'Kept evaluation separate from generation so a failed check can be traced to the input and the result.',
  stage: 'prototype', tags: ['evaluation'],
  links: [{ label: 'Project', url: 'https://github.com/ahamedfo/medpass' }],
  featured: true, ...overrides,
})
const feed = (entries = []) => ({ schemaVersion: 1, updatedAt: '2026-12-03T18:00:00Z', entries })

async function fixture(t) {
  const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'daily-feed-'))
  t.after(() => fs.rm(folder, { recursive: true, force: true }))
  const projectRoot = path.join(folder, 'checkout')
  const privateDir = path.join(folder, 'private')
  await fs.mkdir(path.join(projectRoot, 'content'), { recursive: true })
  const input = path.join(folder, 'candidate.json')
  const feedPath = path.join(projectRoot, 'content', 'daily.json')
  await fs.writeFile(input, JSON.stringify(entry()))
  return { folder, projectRoot, privateDir, input, feedPath }
}

async function approved(t, overrides = {}) {
  const f = await fixture(t)
  await fs.writeFile(f.input, JSON.stringify(entry(overrides)))
  const draft = await propose(f)
  await approve({ ...f, draftId: draft.draftId, sha256: draft.sha256 })
  return { ...f, draftId: draft.draftId, draft }
}

test('accepts a complete plain-text entry and binds object fields in canonical order', () => {
  const candidate = entry()
  assert.equal(validateEntry(candidate).id, candidate.id)
  const reordered = Object.fromEntries(Object.entries(candidate).reverse())
  assert.equal(entryHash(candidate), entryHash(reordered))
  assert.notEqual(entryHash(candidate), entryHash(entry({ title: 'One word changed' })))
})

test('rejects unknown private fields at every public level', () => {
  for (const extra of [{ transcript: 'private' }, { evidenceRefs: ['local'] }, { score: 8 }, { approvedBy: 'bot' }]) {
    assert.throws(() => validateEntry(entry(extra)), /unknown fields/)
  }
  assert.throws(() => validateEntry(entry({ links: [{ label: 'Project', url: 'https://github.com', token: 'private' }] })), /unknown fields/)
  assert.throws(() => validateFeed({ ...feed(), privateNotes: 'hidden' }), /unknown fields/)
})

test('rejects markup, script-like input, control characters, links and local paths in prose', () => {
  for (const title of ['<script>alert(1)</script>', '$(touch /tmp/example)', '`run code`', 'Line\nTwo', 'Hidden\u202eText', 'Read https://example.com', '/Users/ahamed/private', 'C:\\secret\\file', '[click](example)']) {
    assert.throws(() => validateEntry(entry({ title })), /plain text|embedded links|local paths/)
  }
})

test('rejects invalid calendar dates, enums, excessive length and duplicate tags', () => {
  for (const change of [{ date: '2026-02-30' }, { date: '2026-2-03' }, { kind: 'work' }, { stage: 'shipped' }, { title: 'x'.repeat(101) }, { summary: '' }, { featured: 'true' }, { tags: ['AI', 'ai'] }, { tags: Array(7).fill('tag') }]) {
    assert.throws(() => validateEntry(entry(change)))
  }
})

test('allows normal public HTTPS links including a YouTube video query', () => {
  validateEntry(entry({ links: [{ label: 'Video', url: 'https://www.youtube.com/watch?v=5SOZ20GybcU' }] }))
})

test('rejects unsafe protocols, internal hosts, literal IPs, credentials, tokens and local paths', () => {
  for (const url of [
    'javascript:alert(1)', 'file:///Users/ahamed/secret', 'http://github.com', 'mailto:person@example.com',
    'https://localhost', 'https://localhost.', 'https://device.local', 'https://service.internal',
    'https://server.lan', 'https://service.localdomain', 'https://router.home', 'https://service.corp',
    'https://service.intranet', 'https://example.test', 'https://127.0.0.1', 'https://2130706433',
    'https://[::1]', 'https://user:pass@github.com', 'https://github.com:8443',
    'https://github.com/path?token=secret', 'https://github.com/Users/ahamed/private',
    'https://github.com/%2555sers/ahamed/private', 'https://github.com/a%0Ab',
    'https://github.com\\@localhost',
  ]) assert.throws(() => validateEntry(entry({ links: [{ label: 'Link', url }] })), undefined, url)
})

test('feed enforces unique IDs, descending dates, real timestamps and one daily feature', () => {
  assert.throws(() => validateFeed(feed([entry(), entry()])), /IDs must be unique/)
  assert.throws(() => validateFeed(feed([entry(), entry({ id: 'another', date: '2026-12-04' })])), /newest date/)
  assert.throws(() => validateFeed(feed([entry(), entry({ id: 'another' })])), /one featured/)
  assert.throws(() => validateFeed({ ...feed(), updatedAt: '2026-02-30T18:00:00Z' }), /real timestamp/)
  validateFeed(feed([entry(), entry({ id: 'another', featured: false })]))
})

test('propose saves only a validated candidate to private storage with restricted permissions', async t => {
  const f = await fixture(t)
  const draft = await propose(f)
  assert.deepEqual(draft.entry, entry())
  assert.equal(draft.sha256, entryHash(entry()))
  const stat = await fs.stat(path.join(f.privateDir, 'drafts', `${draft.draftId}.json`))
  assert.equal(stat.mode & 0o777, 0o600)
  await assert.rejects(fs.access(f.feedPath))
})

test('private storage cannot be placed inside the checkout or routed there by a symlink', async t => {
  const f = await fixture(t)
  await assert.rejects(propose({ ...f, privateDir: path.join(f.projectRoot, 'drafts') }), /outside the checkout/)
  const link = path.join(f.folder, 'link')
  await fs.symlink(f.projectRoot, link)
  await assert.rejects(propose({ ...f, privateDir: path.join(link, 'drafts') }), /outside the checkout/)
})

test('does not let a private drafts subdirectory point outside its state directory', async t => {
  const f = await fixture(t)
  await fs.mkdir(f.privateDir)
  await fs.symlink(f.projectRoot, path.join(f.privateDir, 'drafts'))
  await assert.rejects(propose(f), /must not point outside/)
})

test('requires a separate approval whose hash matches the exact public wording', async t => {
  const f = await fixture(t)
  const draft = await propose(f)
  await assert.rejects(importDraft({ ...f, draftId: draft.draftId }), /ENOENT/)
  await assert.rejects(approve({ ...f, draftId: draft.draftId, sha256: '0'.repeat(64) }), /exact reviewed entry/)
  await approve({ ...f, draftId: draft.draftId, sha256: draft.sha256 })
  assert.equal((await importDraft({ ...f, draftId: draft.draftId })).imported, true)
})

test('changing an approved draft without updating its hash invalidates the draft', async t => {
  const f = await approved(t)
  const filename = path.join(f.privateDir, 'drafts', `${f.draftId}.json`)
  const changed = { ...f.draft, entry: entry({ title: 'Different wording' }) }
  await fs.writeFile(filename, JSON.stringify(changed))
  await assert.rejects(importDraft(f), /changed after proposal/)
  await assert.rejects(fs.access(f.feedPath))
})

test('updating a draft hash still cannot reuse the prior approval', async t => {
  const f = await approved(t)
  const changedEntry = entry({ title: 'Different wording' })
  await fs.writeFile(path.join(f.privateDir, 'drafts', `${f.draftId}.json`), JSON.stringify({ ...f.draft, entry: changedEntry, sha256: entryHash(changedEntry) }))
  await assert.rejects(importDraft(f), /approval does not match/)
})

test('rejects approval tampering and path traversal draft IDs', async t => {
  const f = await approved(t)
  const filename = path.join(f.privateDir, 'approvals', `${f.draftId}.json`)
  const approval = JSON.parse(await fs.readFile(filename, 'utf8'))
  await fs.writeFile(filename, JSON.stringify({ ...approval, sha256: '0'.repeat(64) }))
  await assert.rejects(importDraft(f), /approval does not match/)
  await fs.writeFile(filename, JSON.stringify({ ...approval, automaticallyApproved: true }))
  await assert.rejects(importDraft(f), /unknown fields/)
  await assert.rejects(importDraft({ ...f, draftId: '../../secret' }), /invalid draft ID/)
})

test('repeat import is a no-op that preserves the timestamp and exact feed bytes', async t => {
  const f = await approved(t)
  assert.equal((await importDraft(f)).imported, true)
  const before = await fs.readFile(f.feedPath, 'utf8')
  assert.equal((await importDraft(f)).imported, false)
  assert.equal(await fs.readFile(f.feedPath, 'utf8'), before)
  assert.deepEqual(JSON.parse(before).entries, [entry()])
})

test('will not overwrite an existing ID with different approved wording', async t => {
  const f = await approved(t)
  await fs.writeFile(f.feedPath, JSON.stringify(feed([entry({ title: 'Existing text' })])))
  const before = await fs.readFile(f.feedPath, 'utf8')
  await assert.rejects(importDraft(f), /already exists with different content/)
  assert.equal(await fs.readFile(f.feedPath, 'utf8'), before)
})

test('imports remain sorted and reject a second featured entry for the same date atomically', async t => {
  const f = await approved(t)
  await fs.writeFile(f.feedPath, JSON.stringify(feed([entry({ id: 'older-entry', date: '2026-12-02' })])))
  await importDraft(f)
  assert.deepEqual(JSON.parse(await fs.readFile(f.feedPath, 'utf8')).entries.map(item => item.date), ['2026-12-03', '2026-12-02'])
  const before = await fs.readFile(f.feedPath, 'utf8')
  await fs.writeFile(f.input, JSON.stringify(entry({ id: 'new-feature' })))
  const draft = await propose(f)
  await approve({ ...f, draftId: draft.draftId, sha256: draft.sha256 })
  await assert.rejects(importDraft({ ...f, draftId: draft.draftId }), /one featured/)
  assert.equal(await fs.readFile(f.feedPath, 'utf8'), before)
  assert.deepEqual((await fs.readdir(path.dirname(f.feedPath))).sort(), ['daily.json'])
})

test('refuses unsafe output paths and respects the exclusive import lock', async t => {
  const f = await approved(t)
  for (const feed of [path.join(f.folder, 'public.json'), '.git/new.json', 'new.json', 'content/new.md', 'content/.hidden.json']) {
    await assert.rejects(importDraft({ ...f, feed }), /JSON file inside the content/)
  }
  await fs.writeFile(`${f.feedPath}.lock`, '')
  await assert.rejects(importDraft(f), /locked by another import/)
  await assert.rejects(fs.access(f.feedPath))
})

test('rejects malformed JSON, symlink inputs and invalid existing feeds', async t => {
  const f = await fixture(t)
  await fs.writeFile(f.input, '{')
  await assert.rejects(propose(f), /invalid JSON/)
  await fs.writeFile(f.input, JSON.stringify(entry()))
  const link = path.join(f.folder, 'candidate-link.json')
  await fs.symlink(f.input, link)
  await assert.rejects(propose({ ...f, input: link }), /regular file/)
  const draft = await propose(f)
  await approve({ ...f, draftId: draft.draftId, sha256: draft.sha256 })
  await fs.writeFile(f.feedPath, JSON.stringify({ ...feed(), transcript: 'private' }))
  await assert.rejects(importDraft({ ...f, draftId: draft.draftId }), /unknown fields/)
})

test('CLI completes the propose, explicit approval, import and validation flow in an isolated checkout', async t => {
  const f = await fixture(t)
  const scripts = path.join(f.projectRoot, 'scripts')
  await fs.mkdir(scripts)
  const script = path.join(scripts, 'daily-feed.mjs')
  await fs.copyFile(fileURLToPath(new URL('./daily-feed.mjs', import.meta.url)), script)
  const cli = async (...args) => JSON.parse((await run(process.execPath, [script, ...args])).stdout)
  const draft = await cli('propose', '--input', f.input, '--private-dir', f.privateDir)
  await cli('approve', '--draft', draft.draftId, '--sha256', draft.sha256, '--private-dir', f.privateDir)
  assert.equal((await cli('import', '--draft', draft.draftId, '--private-dir', f.privateDir)).imported, true)
  assert.deepEqual(await cli('validate'), { valid: true })
  await assert.rejects(cli('propose', '--input', f.input, '--private-dir', f.privateDir, '--auto-approve', 'yes'), /unknown or repeated option/)
})
