import { createHash } from 'node:crypto'
import { copyFileSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

// Vite の出力が揃ってから、実際に配信するファイルだけを列挙する。
const dist = fileURLToPath(new URL('../dist/', import.meta.url))
// iOS が自動探索する別名にも同じ画像を配信する。未配置だと HTML が返る。
for (const [size, file] of [[180, 'apple-touch-icon.png'], [120, 'apple-touch-icon-120x120.png']]) {
  for (const suffix of ['', '-precomposed']) {
    const name = 'apple-touch-icon-' + size + 'x' + size + suffix + '.png'
    if (file !== name) copyFileSync(join(dist, file), join(dist, name))
  }
}
copyFileSync(join(dist, 'apple-touch-icon.png'), join(dist, 'apple-touch-icon-precomposed.png'))

const files = readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => relative(dist, join(entry.parentPath, entry.name)).split(sep).join('/'))
  .filter(
    (path) =>
      !['sw.js', '_headers', '_redirects'].includes(path) &&
      !path.endsWith('.map') &&
      !path.split('/').some((part) => part.startsWith('.')),
  )
  .sort()

if (!files.includes('index.html')) throw new Error('先に vite build を実行してください。')
const hash = createHash('sha256').update(readFileSync(new URL(import.meta.url)))
const paths = files.map((path) => {
  hash
    .update(path)
    .update('\0')
    .update(readFileSync(join(dist, path)))
  // Pages では index.html がディレクトリの URL にリダイレクトされる。
  return path === 'index.html' ? './' : path.split('/').map(encodeURIComponent).join('/')
})
const version = hash.digest('hex').slice(0, 20)
writeFileSync(
  join(dist, 'sw.js'),
  `
const root = self.registration.scope
const prefix = 'kyuyo:' + root + ':'
const current = prefix + '${version}'
const urls = new Set(${JSON.stringify(paths)}.map(path => new URL(path, root).href))

// 途中の学習を妨げないよう skipWaiting は使わず、旧版のタブが閉じるまで待つ。
self.addEventListener('install', event => {
  event.waitUntil(caches.open(current).then(cache =>
    cache.addAll([...urls].map(url => new Request(url, { cache: 'reload' })))
  ))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== current) await caches.delete(name)
    }
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  const isHome = request.mode === 'navigate' &&
    [root, root + 'index.html'].includes(url.origin + url.pathname)
  const key = isHome ? root : request.url
  if (!urls.has(key)) return
  event.respondWith(caches.open(current).then(async cache =>
    (await cache.match(key)) ?? fetch(request)
  ))
})
`,
)
console.log(`Offline cache ${version}: ${files.length} files`)
