/**
 * DEPLOYMENT CONTRACT. Read this before changing next.config.js.
 *
 * The site is a static export served from the root of its custom domain at
 * https://portfolio.ahamedtech.com/, so three things must agree:
 *
 *   next.config.js  basePath and assetPrefix are both empty
 *   this file       BASE_PATH matches them
 *   the workflow    uploads the `out` directory
 *
 * next/link prefixes internal hrefs automatically. A plain <img src>, a <link>,
 * or a fetch of a file in public/ does NOT, so every raw static asset must go
 * through asset(). There are no raw assets on the site today; this stays so the
 * first one added does not silently 404 in production while working locally.
 *
 * Direct links: `output: 'export'` writes one HTML file per route, including
 * one per case study id, so /work/<id> resolves without client-side routing.
 */
export const BASE_PATH = ''

export const asset = (p: string) => `${BASE_PATH}${p}`
