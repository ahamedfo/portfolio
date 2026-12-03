import http from 'node:http'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = await fs.realpath(path.join(path.dirname(fileURLToPath(import.meta.url)), '../out'))
const port = Number(process.env.PORT ?? 3147)
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.txt': 'text/plain', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.vtt': 'text/vtt; charset=utf-8' }

http.createServer(async (request, response) => {
  try {
    if (!['GET', 'HEAD'].includes(request.method)) {
      response.writeHead(405).end()
      return
    }
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
    if (pathname !== '/portfolio' && !pathname.startsWith('/portfolio/')) {
      response.writeHead(404).end('Not found')
      return
    }
    const relative = pathname.slice('/portfolio'.length).replace(/^\//, '')
    const candidate = path.resolve(root, relative || 'index.html')
    if (!candidate.startsWith(`${root}${path.sep}`)) throw new Error('Invalid path')
    let filename
    for (const attempt of [candidate, `${candidate}.html`, path.join(candidate, 'index.html')]) {
      try {
        if (!(await fs.stat(attempt)).isFile()) continue
        const real = await fs.realpath(attempt)
        if (real.startsWith(`${root}${path.sep}`)) filename = real
        break
      } catch { /* Try the next static export path. */ }
    }
    if (!filename) {
      response.writeHead(404).end('Not found')
      return
    }
    const bytes = await fs.readFile(filename)
    const headers = { 'Content-Type': types[path.extname(filename)] ?? 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Accept-Ranges': 'bytes' }
    if (request.method === 'GET' && request.headers.range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range)
      const start = match?.[1] ? Number(match[1]) : Math.max(0, bytes.length - Number(match?.[2]))
      const end = match?.[1] && match[2] ? Math.min(Number(match[2]), bytes.length - 1) : bytes.length - 1
      if (!match || (!match[1] && !match[2]) || !Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= bytes.length) {
        response.writeHead(416, { ...headers, 'Content-Range': `bytes */${bytes.length}` }).end()
        return
      }
      const slice = bytes.subarray(start, end + 1)
      response.writeHead(206, { ...headers, 'Content-Length': slice.length, 'Content-Range': `bytes ${start}-${end}/${bytes.length}` }).end(slice)
      return
    }
    response.writeHead(200, { ...headers, 'Content-Length': bytes.length })
    response.end(request.method === 'HEAD' ? undefined : bytes)
  } catch {
    response.writeHead(400).end('Invalid request')
  }
}).listen(port, '127.0.0.1', () => console.log(`Studio preview: http://127.0.0.1:${port}/portfolio`))
