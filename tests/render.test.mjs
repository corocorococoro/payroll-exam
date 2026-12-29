import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
test('各画面と採点前の総合実技をサーバーや通信なしで描画する', async () => {
  const server = await createServer({
    server: { middlewareMode: true, ws: false, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
    appType: 'custom',
  })
  try {
    const { default: App } = await server.ssrLoadModule('/src/App.vue')
    const { state, ready } = await server.ssrLoadModule('/src/storage.ts')
    const { start, moveFinal } = await server.ssrLoadModule('/src/study.ts')
    ready.value = true
    const view = async (hash) => {
      globalThis.location = { hash }
      return renderToString(createSSRApp(App))
    }
    assert.match(await view('#home'), /30単元・160問/)
    assert.match(await view('#lab'), /総合実技・一括採点/)
    assert.match(await view('#learn'), /月額表の行と列を選ぶ/)
    assert.match(await view('#exam'), /第3回/)
    assert.match(await view('#record'), /分野別の進み具合/)
    start(state.value, 'final-check')
    const run = state.value.runs['final-check']
    run.input = '252890'
    moveFinal(state.value, 1)
    const html = await view('#play/final-check')
    assert.match(html, /252,890円/)
    assert.match(html, /前の回答を確認/)
    assert.doesNotMatch(html, /答え合わせ|class="explain"|ヒントを見る/)
    start(state.value, 'correction')
    assert.doesNotMatch(await view('#play/correction'), /訂正承認後/)
  } finally {
    delete globalThis.location
    await server.close()
  }
})
