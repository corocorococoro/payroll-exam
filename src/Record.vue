<script setup lang="ts">
import { computed, ref } from 'vue'
import { Download, Upload, CheckCircle2 } from '@lucide/vue'
import { state as s, warning, saving } from './storage'
import { passed, dayKey, validProgress, type Progress } from './study'
import { sections, lessons, labs } from './catalog'
defineProps<{ offline: boolean }>()
const file = ref<HTMLInputElement>()
const pending = ref<Progress>()
const notice = ref('')
const groups = computed(() =>
  [
    ...sections.map((section) => ({
      ...section,
      items: lessons.filter((m) => m.section === section.slug),
    })),
    { name: '実務演習', slug: 'labs', items: labs },
  ].map((g) => ({ ...g, done: g.items.filter((x) => passed(s.value, x)).length })),
)
function backup() {
  const link = document.createElement('a')
  const url = URL.createObjectURL(new Blob([JSON.stringify(s.value)], { type: 'application/json' }))
  link.href = url
  link.download = 'kyuyo-' + dayKey() + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
async function restore() {
  const selected = file.value?.files?.[0]
  if (!selected) return
  file.value!.value = ''
  pending.value = undefined
  notice.value = ''
  try {
    if (selected.size > 10_000_000) throw Error()
    const data = JSON.parse(await selected.text())
    if (!validProgress(data)) throw Error()
    pending.value = data
  } catch {
    notice.value = 'このファイルは復元できませんでした。現在の記録は変更していません。'
  }
}
function apply() {
  if (!pending.value || warning.value) return
  s.value = pending.value
  pending.value = undefined
  notice.value = 'バックアップの内容を読み込みました。'
}
</script>
<template>
  <div class="stack">
    <h1>学習記録</h1>
    <section class="panel stack">
      <h2>分野別の進み具合</h2>
      <p>一度の挑戦で全問正解した単元・演習を数えます。</p>
      <a v-if="s.finalAnswers" href="#lab">総合実技の直近の採点を見る →</a>
      <div v-for="g in groups" :key="g.slug">
        <div class="row between">
          <b>{{ g.name }}</b
          ><small>{{ g.done }} / {{ g.items.length }}</small>
        </div>
        <progress :max="g.items.length" :value="g.done" />
      </div>
    </section>
    <section class="panel stack">
      <h2>模試の記録</h2>
      <template v-if="s.results[0]">
        <p>
          直近の得点　<strong>{{ s.results[0].score }} 点</strong>　{{
            s.results[0].score >= 70
              ? '合格ライン到達'
              : '合格ラインまであと' + (70 - s.results[0].score) + '点'
          }}
        </p>
        <a href="#exam">模試の結果と解説を見る →</a>
      </template>
      <p v-else>模試を受けると、得点と合格ライン（70点）までの差を確認できます。</p>
    </section>
    <section class="panel stack">
      <h2>この端末のデータ</h2>
      <div class="row">
        <CheckCircle2 :size="18" />{{ warning ? '一時保存のみ' : saving }} ／
        {{ offline ? 'オフライン利用可' : 'オフライン準備未完了' }}
      </div>
      <p>
        改訂版の記録はこのブラウザに保存されます。旧版のバックアップは読み込めません。機種変更やサイトデータの削除前に、バックアップを保存してください。
      </p>
      <div class="row wrap">
        <button class="primary" @click="backup"><Download :size="19" />バックアップを保存</button>
        <button class="secondary" :disabled="!!warning" @click="file?.click()">
          <Upload :size="19" />ファイルから復元
        </button>
        <input type="file" ref="file" hidden accept=".json" @change="restore" />
      </div>
      <div v-if="pending" class="stack">
        <p>
          今の記録を、選択したファイルの記録（学習日数
          {{ Object.keys(pending.days).length }} 日、模試
          {{ pending.results.length }} 回）で置き換えます。元の記録は戻せません。
        </p>
        <div class="row wrap">
          <button class="secondary" @click="pending = undefined">キャンセル</button
          ><button class="primary" @click="apply">記録を置き換える</button>
        </div>
      </div>
      <p role="status">{{ notice }}</p>
    </section>
  </div>
</template>
