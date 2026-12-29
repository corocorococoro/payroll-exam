// ビルド後の配信ファイルを検査する。ブラウザのキャッシュやネット接続には依存しない。
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const dist = join(root, 'dist')
const read = (name) => readFileSync(join(dist, name))
const html = read('index.html').toString()
const manifest = JSON.parse(read('manifest.webmanifest'))
const worker = read('sw.js').toString()
const asset = (url) => {
  const name = url.replace(/^\.?\//, '')
  assert.ok(read(name).length > 0, name)
  assert.ok(worker.includes(JSON.stringify(name)), 'オフライン対象外 ' + name)
  return name
}

assert.equal(manifest.display, 'standalone')
assert.equal(manifest.start_url, './')
assert.ok(html.includes('apple-touch-icon.png'))
for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) asset(url)
for (const icon of manifest.icons) {
  const png = read(asset(icon.src))
  assert.equal(png.readUInt32BE(0), 0x89504e47)
  assert.equal(icon.sizes, png.readUInt32BE(16) + 'x' + png.readUInt32BE(20))
}
for (const suffix of ['', '-precomposed', '-180x180', '-180x180-precomposed']) {
  assert.deepEqual(read(asset('apple-touch-icon' + suffix + '.png')), read('apple-touch-icon.png'))
}
asset('apple-touch-icon-120x120-precomposed.png')
assert.ok(worker.includes('"./"'))
const files = readdirSync(dist, { recursive: true })
for (const path of files) {
  assert.doesNotMatch(
    path,
    /(^|[/\\])(\.env|\.git|\.openai|node_modules|kyuyo-\d{4}-)|\.(php|map)$/i,
  )
}

const docs = [
  'README.md',
  'AGENTS.md',
  ...readdirSync(join(root, 'docs'))
    .filter((p) => p.endsWith('.md'))
    .map((p) => 'docs/' + p),
]
for (const doc of docs) {
  const body = readFileSync(join(root, doc), 'utf8')
  for (const [, link, image] of body.matchAll(/\]\(([^)]+)\)|<img src="([^"]+)"/g)) {
    const ref = link ?? image
    if (!ref || /^(https?:|#)/.test(ref)) continue
    const target = resolve(root, dirname(doc), ref.split('#')[0])
    assert.ok(statSync(target).isFile(), doc + ' → ' + ref)
  }
}
console.log('配信ファイル・ホーム画面アイコン・オフライン対象・文書リンクを確認しました。')
