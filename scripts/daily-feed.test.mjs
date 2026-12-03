import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import * as fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { approve, entryHash, importDraft, prepareImage, proposalHash, propose, validateEntry, validateFeed, validateImageAssets } from './daily-feed.mjs'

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
const photoSource = (bytes, extension = 'png') => `/daily/${createHash('sha256').update(bytes).digest('hex')}.${extension}`
const image = (overrides = {}) => ({
  src: photoSource(PNG), alt: 'An evaluation result on a local test screen',
  caption: 'A public-safe view of the prototype.', width: 640, height: 480, ...overrides,
})
// Synthetic 1x1 color swatches, not private photographs.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAADElEQVQImWPQLfAAAAGzAObw/YxVAAAAAElFTkSuQmCC', 'base64')
const OTHER_PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAADElEQVQImWO4trEQAARZAfmDvuLoAAAAAElFTkSuQmCC', 'base64')
const JPEG = Buffer.from('/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABAb/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCIAFTr/9k=', 'base64')
const OTHER_JPEG = Buffer.from('/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABQb/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCjgJQ2/9k=', 'base64')

async function addImage(f, value = image(), bytes = PNG) {
  const directory = path.join(f.projectRoot, 'public', 'daily')
  await fs.mkdir(directory, { recursive: true })
  const filename = path.join(directory, path.basename(value.src))
  await fs.writeFile(filename, bytes)
  return filename
}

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

async function cliFixture(t) {
  const f = await fixture(t)
  const scripts = path.join(f.projectRoot, 'scripts')
  await fs.mkdir(scripts)
  const script = path.join(scripts, 'daily-feed.mjs')
  await fs.copyFile(fileURLToPath(new URL('./daily-feed.mjs', import.meta.url)), script)
  return { ...f, cli: async (...args) => JSON.parse((await run(process.execPath, [script, ...args])).stdout) }
}

test('accepts a complete plain-text entry and binds object fields in canonical order', () => {
  const candidate = entry()
  assert.equal(validateEntry(candidate).id, candidate.id)
  const reordered = Object.fromEntries(Object.entries(candidate).reverse())
  assert.equal(entryHash(candidate), entryHash(reordered))
  assert.notEqual(entryHash(candidate), entryHash(entry({ title: 'One word changed' })))
})

test('optional image preserves legacy entries and binds every public image field to approval', () => {
  assert.deepEqual(validateEntry(entry()), entry())
  assert.equal(Object.hasOwn(validateEntry(entry()), 'image'), false)
  const candidate = entry({ image: image() })
  assert.deepEqual(validateEntry(candidate).image, image())
  const reordered = { ...candidate, image: Object.fromEntries(Object.entries(image()).reverse()) }
  assert.equal(entryHash(candidate), entryHash(reordered))
  for (const change of [{ src: '/daily/another-image.png' }, { alt: 'A different description' }, { caption: 'Changed public caption' }, { width: 641 }, { height: 481 }]) {
    assert.notEqual(entryHash(candidate), entryHash(entry({ image: image(change) })))
  }
})

test('image object rejects extra metadata, missing fields, unsafe text, and invalid dimensions', () => {
  for (const change of [
    { location: 'private' }, { exif: 'private' }, { originalPath: '/Users/ahamed/private.jpg' },
    { alt: '' }, { caption: '' }, { alt: '<img src=x>' }, { caption: 'Read https://example.com' },
    { alt: 'x'.repeat(181) }, { caption: 'x'.repeat(241) },
    { width: 0 }, { height: -1 }, { width: 8193 }, { height: 1.5 }, { width: '640' },
  ]) assert.throws(() => validateEntry(entry({ image: image(change) })))
  const { caption, ...incomplete } = image()
  assert.throws(() => validateEntry(entry({ image: incomplete })), /missing or unknown/)
  for (const value of [null, undefined, [], 'image.png']) {
    assert.throws(() => validateEntry(entry({ image: value })))
  }
})

test('image source accepts only a bounded local daily asset basename', () => {
  for (const src of [
    'https://example.com/image.png', '//example.com/image.png', 'data:image/png;base64,abc',
    '/Users/ahamed/image.png', '/daily/../image.png', '/daily/%2e%2e/image.png',
    '/daily/nested/image.png', '/daily/.hidden.png', '/daily/a%2fb.png', '/daily/a.png?token=x',
    '/daily/a.png#photo', '/daily/a.svg', '/daily/a.gif', '/daily/a.png.jpg.exe',
    `/daily/${'a'.repeat(97)}.png`,
  ]) assert.throws(() => validateEntry(entry({ image: image({ src }) })), /safe local/)
  for (const src of ['/daily/2026-12-03-test.png', '/daily/photo_1.jpg', '/daily/a.jpeg', '/daily/a.webp']) {
    validateEntry(entry({ image: image({ src }) }))
  }
})

test('pure feed validation checks image shape without reading the filesystem', () => {
  validateFeed(feed([entry({ image: image({ src: '/daily/not-copied-yet.png' }) })]))
})

test('asset validation accepts regular local PNG, JPEG and WebP signatures', async t => {
  const f = await fixture(t)
  const signatures = [PNG, Buffer.from([255, 216, 255, 224]), Buffer.from([255, 216, 255, 224]), Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP')])]
  const photos = ['png', 'jpg', 'jpeg', 'webp'].map((extension, index) => image({ src: photoSource(signatures[index], extension) }))
  for (let index = 0; index < photos.length; index++) await addImage(f, photos[index], signatures[index])
  const entries = photos.map((photo, index) => entry({ id: `photo-${index}`, featured: false, image: photo }))
  assert.deepEqual(await validateImageAssets(feed(entries), f.projectRoot), { imagesChecked: 4 })
  await assert.rejects(validateImageAssets(feed(), f.projectRoot), /unreferenced/)
  assert.deepEqual(await validateImageAssets(feed(), f.projectRoot, { allowUnreferenced: true }), { imagesChecked: 0 })
})

test('asset validation rejects missing, empty, oversized, and extension-mismatched files', async t => {
  const f = await fixture(t)
  const candidate = feed([entry({ image: image() })])
  await assert.rejects(validateImageAssets(candidate, f.projectRoot), /ENOENT/)
  const filename = await addImage(f, image(), Buffer.alloc(0))
  await assert.rejects(validateImageAssets(candidate, f.projectRoot), /under 10 MB/)
  await fs.writeFile(filename, Buffer.from('not an image'))
  await assert.rejects(validateImageAssets(candidate, f.projectRoot), /signature/)
  await fs.writeFile(filename, PNG)
  const handle = await fs.open(filename, 'r+')
  await handle.truncate(10_000_000)
  await handle.close()
  await assert.rejects(validateImageAssets(candidate, f.projectRoot), /under 10 MB/)
})

test('asset validation rejects symlinked files and image directories', async t => {
  const f = await fixture(t)
  const filename = await addImage(f)
  const privatePhoto = path.join(f.folder, 'private-image.png')
  await fs.writeFile(privatePhoto, PNG)
  await fs.rm(filename)
  await fs.symlink(privatePhoto, filename)
  await assert.rejects(validateImageAssets(feed([entry({ image: image() })]), f.projectRoot), /regular file without symlinks/)
  await fs.rm(path.join(f.projectRoot, 'public', 'daily'), { recursive: true })
  await fs.symlink(f.folder, path.join(f.projectRoot, 'public', 'daily'))
  await assert.rejects(validateImageAssets(feed([entry({ image: image() })]), f.projectRoot), /directories.*without symlinks/)
})

test('a photo pathname atomically replaced during hashing is rejected', async t => {
  const f = await fixture(t)
  const filename = await addImage(f)
  const replacement = path.join(f.folder, 'replacement.png')
  await fs.writeFile(replacement, OTHER_PNG)
  const opened = await fs.open(filename, 'r')
  const fileHandlePrototype = Object.getPrototypeOf(opened)
  await opened.close()
  const read = fileHandlePrototype.read
  let replaced = false
  t.mock.method(fileHandlePrototype, 'read', async function (...args) {
    const result = await read.apply(this, args)
    if (!replaced) {
      replaced = true
      await fs.rename(replacement, filename)
    }
    return result
  })
  await assert.rejects(validateImageAssets(feed([entry({ image: image() })]), f.projectRoot), /changed while it was being read|path changed/)
  assert.equal(replaced, true)
})

test('approval and import require the referenced photo, including after an approval', async t => {
  const f = await fixture(t)
  await fs.writeFile(f.input, JSON.stringify(entry({ image: image() })))
  await assert.rejects(propose(f), /ENOENT/)
  const filename = await addImage(f)
  const draft = await propose(f)
  const options = { ...f, draftId: draft.draftId, sha256: draft.sha256 }
  await fs.rm(filename)
  await assert.rejects(approve(options), /ENOENT/)
  await fs.writeFile(filename, PNG)
  await approve(options)
  await fs.rm(filename)
  await assert.rejects(importDraft(options), /ENOENT/)
  await assert.rejects(fs.access(f.feedPath))
  await fs.writeFile(filename, PNG)
  assert.equal((await importDraft(options)).imported, true)
  assert.deepEqual(JSON.parse(await fs.readFile(f.feedPath, 'utf8')).entries[0].image, image())
})

test('image metadata cannot be changed while reusing a prior approval', async t => {
  const f = await fixture(t)
  await addImage(f)
  await fs.writeFile(f.input, JSON.stringify(entry({ image: image() })))
  const draft = await propose(f)
  await approve({ ...f, draftId: draft.draftId, sha256: draft.sha256 })
  const changedEntry = entry({ image: image({ caption: 'A changed public caption' }) })
  await fs.writeFile(path.join(f.privateDir, 'drafts', `${draft.draftId}.json`), JSON.stringify({ ...draft, entry: changedEntry, sha256: proposalHash(changedEntry, draft.imageSha256) }))
  await assert.rejects(importDraft({ ...f, draftId: draft.draftId }), /approval does not match/)
})

test('valid PNG and JPEG replacements cannot reuse a proposal or approval', async t => {
  for (const [extension, original, replacement] of [['png', PNG, OTHER_PNG], ['jpg', JPEG, OTHER_JPEG]]) {
    const f = await fixture(t)
    const photo = image({ src: photoSource(original, extension), width: 1, height: 1 })
    const candidate = entry({ image: photo })
    const filename = await addImage(f, photo, original)
    await fs.writeFile(f.input, JSON.stringify(candidate))
    const draft = await propose(f)
    const options = { ...f, draftId: draft.draftId, sha256: draft.sha256 }
    assert.equal(draft.imageSha256, createHash('sha256').update(original).digest('hex'))
    assert.equal(draft.sha256, proposalHash(candidate, draft.imageSha256))
    await fs.writeFile(filename, replacement)
    await assert.rejects(approve(options), /image bytes changed/)
    await fs.writeFile(filename, original)
    await approve(options)
    await fs.writeFile(filename, replacement)
    await assert.rejects(importDraft(options), /image bytes changed/)
    await assert.rejects(fs.access(f.feedPath))
    await fs.writeFile(filename, original)
    await importDraft(options)
    const publicFeed = await fs.readFile(f.feedPath, 'utf8')
    assert.equal(publicFeed.includes('imageSha256'), false)
    assert.equal(publicFeed.includes(draft.imageSha256), true, 'only the public asset digest appears in its filename')
    assert.equal(publicFeed.includes(draft.sha256), false, 'the private combined approval hash remains private')
    assert.equal((await importDraft(options)).imported, false)
  }
})

test('tampering with a photo digest and proposal hash still cannot reuse the previous approval', async t => {
  const f = await fixture(t)
  const candidate = entry({ image: image() })
  await addImage(f)
  await fs.writeFile(f.input, JSON.stringify(candidate))
  const draft = await propose(f)
  const options = { ...f, draftId: draft.draftId, sha256: draft.sha256 }
  await approve(options)
  const changedEntry = entry({ image: image({ src: photoSource(OTHER_PNG) }) })
  await addImage(f, changedEntry.image, OTHER_PNG)
  const changedDigest = createHash('sha256').update(OTHER_PNG).digest('hex')
  const changed = { ...draft, entry: changedEntry, imageSha256: changedDigest, sha256: proposalHash(changedEntry, changedDigest) }
  await fs.writeFile(path.join(f.privateDir, 'drafts', `${draft.draftId}.json`), JSON.stringify(changed))
  await assert.rejects(importDraft(options), /approval does not match/)
  await assert.rejects(approve(options), /exact reviewed entry/)
  await assert.rejects(fs.access(f.feedPath))
})

test('prepare-image installs complete content-addressed derivatives without overwriting existing images', async t => {
  const f = await fixture(t)
  const source = path.join(f.folder, 'reviewed.png')
  await fs.writeFile(source, PNG)
  const results = await Promise.all([prepareImage({ ...f, input: source }), prepareImage({ ...f, input: source })])
  assert.deepEqual(results.map(result => result.created).sort(), [false, true])
  assert.equal(results[0].src, photoSource(PNG))
  assert.deepEqual(await fs.readFile(path.join(f.projectRoot, 'public', results[0].src)), PNG)
  await fs.writeFile(source, OTHER_PNG)
  const next = await prepareImage({ ...f, input: source })
  assert.equal(next.src, photoSource(OTHER_PNG))
  assert.equal(next.created, true)
  const directory = path.join(f.projectRoot, 'public', 'daily')
  assert.deepEqual((await fs.readdir(directory)).sort(), [path.basename(photoSource(PNG)), path.basename(photoSource(OTHER_PNG))].sort())
  await fs.writeFile(path.join(directory, path.basename(next.src)), PNG)
  await assert.rejects(prepareImage({ ...f, input: source }), /filename does not match/)
  assert.deepEqual(await fs.readFile(path.join(directory, path.basename(next.src))), PNG, 'an existing asset is never overwritten')
  assert.equal((await fs.readdir(directory)).some(name => name.startsWith('.prepare-')), false)
})

test('prepare-image rejects unchecked paths and removes incomplete temporary files on write failure', async t => {
  const f = await fixture(t)
  const source = path.join(f.folder, 'reviewed.png')
  await fs.writeFile(source, PNG)
  const link = path.join(f.folder, 'linked.png')
  await fs.symlink(source, link)
  await assert.rejects(prepareImage({ ...f, input: link }), /regular file without symlinks/)
  const inCheckout = path.join(f.projectRoot, 'reviewed.png')
  await fs.copyFile(source, inCheckout)
  await assert.rejects(prepareImage({ ...f, input: inCheckout }), /outside the checkout/)
  const unknown = path.join(f.folder, 'reviewed.gif')
  await fs.copyFile(source, unknown)
  await assert.rejects(prepareImage({ ...f, input: unknown }), /extension/)
  const opened = await fs.open(source, 'r')
  const prototype = Object.getPrototypeOf(opened)
  await opened.close()
  const writeFile = prototype.writeFile
  const mock = t.mock.method(prototype, 'writeFile', async function (bytes, ...args) {
    await writeFile.call(this, bytes.subarray(0, 12), ...args)
    throw new Error('injected interrupted write')
  })
  await assert.rejects(prepareImage({ ...f, input: source }), /interrupted write/)
  mock.mock.restore()
  assert.deepEqual(await fs.readdir(path.join(f.projectRoot, 'public', 'daily')), [])
  assert.equal((await prepareImage({ ...f, input: source })).created, true, 'a retry safely completes preparation')
})

test('full-feed validation rejects every unreferenced public/daily item, even for a text-only feed', async t => {
  const f = await fixture(t)
  await fs.mkdir(path.join(f.projectRoot, 'public', 'daily'), { recursive: true })
  const directory = path.join(f.projectRoot, 'public', 'daily')
  for (const name of ['raw-photo.png', path.basename(photoSource(PNG)), '.DS_Store', '.prepare-interrupted.tmp', 'private.txt']) {
    await fs.writeFile(path.join(directory, name), PNG)
    await assert.rejects(validateImageAssets(feed(), f.projectRoot), /unreferenced/)
    await fs.rm(path.join(directory, name))
  }
  await fs.mkdir(path.join(directory, 'unreviewed'))
  await assert.rejects(validateImageAssets(feed(), f.projectRoot), /without directories or symlinks/)
  await fs.rm(path.join(directory, 'unreviewed'), { recursive: true })
  await fs.symlink(f.folder, path.join(directory, 'linked'))
  await assert.rejects(validateImageAssets(feed(), f.projectRoot), /without directories or symlinks/)
  await fs.rm(path.join(directory, 'linked'))
  assert.deepEqual(await validateImageAssets(feed(), f.projectRoot), { imagesChecked: 0 })
})

test('a second candidate can be proposed and approved alongside existing published images', async t => {
  const f = await fixture(t)
  await addImage(f)
  await fs.writeFile(f.input, JSON.stringify(entry({ image: image() })))
  const first = await propose(f)
  await approve({ ...f, draftId: first.draftId, sha256: first.sha256 })
  await importDraft({ ...f, draftId: first.draftId })
  const second = entry({ id: 'second-photo', featured: false, image: image({ src: photoSource(OTHER_PNG) }) })
  await addImage(f, second.image, OTHER_PNG)
  await fs.writeFile(f.input, JSON.stringify(second))
  const draft = await propose(f)
  await approve({ ...f, draftId: draft.draftId, sha256: draft.sha256 })
  assert.equal((await importDraft({ ...f, draftId: draft.draftId })).imported, true)
  assert.deepEqual(await validateImageAssets(JSON.parse(await fs.readFile(f.feedPath, 'utf8')), f.projectRoot), { imagesChecked: 2 })
})

test('CLI rejects orphan photos and post-import valid-image replacements, while preserving the last feed', async t => {
  for (const [extension, original, replacement] of [['png', PNG, OTHER_PNG], ['jpg', JPEG, OTHER_JPEG]]) {
    const { cli, ...f } = await cliFixture(t)
    const source = path.join(f.folder, `reviewed.${extension}`)
    await fs.writeFile(source, original)
    await fs.writeFile(f.feedPath, JSON.stringify(feed()))
    const prepared = await cli('prepare-image', '--input', source)
    assert.equal(prepared.src, photoSource(original, extension))
    assert.deepEqual(await cli('prepare-image', '--input', source), { src: prepared.src, created: false })
    await assert.rejects(cli('validate'), /unreferenced/)
    await fs.writeFile(f.input, JSON.stringify(entry({ image: image({ src: prepared.src, width: 1, height: 1 }) })))
    const draft = await cli('propose', '--input', f.input, '--private-dir', f.privateDir)
    await cli('approve', '--draft', draft.draftId, '--sha256', draft.sha256, '--private-dir', f.privateDir)
    await cli('import', '--draft', draft.draftId, '--private-dir', f.privateDir)
    assert.deepEqual(await cli('validate'), { valid: true })
    const saved = await fs.readFile(f.feedPath)
    const orphan = path.join(f.projectRoot, 'public', 'daily', 'unreviewed-original.png')
    await fs.writeFile(orphan, PNG)
    await assert.rejects(cli('validate'), /unreferenced/)
    await fs.rm(orphan)
    const published = path.join(f.projectRoot, 'public', prepared.src)
    await fs.writeFile(published, replacement)
    await assert.rejects(cli('validate'), /filename does not match its SHA256 content hash/)
    assert.deepEqual(await fs.readFile(f.feedPath), saved)
    await fs.writeFile(published, original)
    assert.deepEqual(await cli('validate'), { valid: true })
    assert.equal((await cli('import', '--draft', draft.draftId, '--private-dir', f.privateDir)).imported, false)
    assert.deepEqual(await fs.readFile(f.feedPath), saved)
  }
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
  await fs.writeFile(f.input, JSON.stringify(entry({ id: 'photo-entry', featured: false, image: image() })))
  await assert.rejects(cli('propose', '--input', f.input, '--private-dir', f.privateDir), /ENOENT/)
  const filename = await addImage(f)
  const photo = await cli('propose', '--input', f.input, '--private-dir', f.privateDir)
  await cli('approve', '--draft', photo.draftId, '--sha256', photo.sha256, '--private-dir', f.privateDir)
  await cli('import', '--draft', photo.draftId, '--private-dir', f.privateDir)
  assert.deepEqual(await cli('validate'), { valid: true })
  await fs.rm(filename)
  await assert.rejects(cli('validate'), /ENOENT/)
  await fs.writeFile(filename, Buffer.from('not a real PNG'))
  await assert.rejects(cli('validate'), /signature/)
})
