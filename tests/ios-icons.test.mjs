import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('ホーム画面用の標準パスと宣言に同じサイズの不透明PNGを配置する', () => {
  const html = readFileSync('index.html', 'utf8')
  const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'))
  for (const [size, name] of [[180, 'apple-touch-icon.png'], [120, 'apple-touch-icon-120x120.png']]) {
    assert.ok(html.includes('rel="apple-touch-icon" sizes="' + size + 'x' + size + '" href="/' + name + '"'))
    const png = readFileSync('public/' + name)
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
    assert.equal(png.readUInt32BE(16), size)
    assert.equal(png.readUInt32BE(20), size)
    assert.equal(png[25], 2)
  }
  assert.ok(manifest.icons.some(i => i.sizes === '180x180' && i.src === './apple-touch-icon.png'))
  assert.equal(readFileSync('public/favicon.ico').readUInt16LE(2), 1)
})
