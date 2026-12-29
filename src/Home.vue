<script setup lang="ts">
import { computed } from 'vue'
import {
  ArrowRight,
  ChevronRight,
  Clock3,
  RotateCcw,
  ChartNoAxesColumn,
  BookOpen,
  Sun,
  Check,
} from '@lucide/vue'
import { state as s } from './storage'
import { byId, lessons, labs } from './catalog'
import { dayKey, mistakes, passed } from './study'
import { examFor } from './exam'
const emit = defineEmits<{ start: [id: string] }>()
const missed = computed(() => mistakes(s.value).length)
const target = computed(
  () =>
    s.value.recent ||
    (missed.value
      ? 'review'
      : ([...lessons, ...labs].find((m) => !passed(s.value, m)) ?? lessons[0]).id),
)
const task = computed(() => byId[target.value])
const resume = computed(() => s.value.runs[target.value])
const total = computed(() => Object.values(s.value.answers).reduce((n, a) => n + a.total, 0))
const rate = computed(() =>
  total.value
    ? Math.round(
        (Object.values(s.value.answers).reduce((n, a) => n + a.right, 0) * 100) / total.value,
      )
    : '–',
)
const week = computed(() =>
  Array.from({ length: 7 }, (_, i) => {
    const date = new Date()
    date.setDate(date.getDate() - 6 + i)
    return {
      label: '日月火水木金土'[date.getDay()],
      num: s.value.days[dayKey(date)] ?? 0,
      key: dayKey(date),
    }
  }),
)
const courses = computed(() => [
  {
    id: 'learn',
    label: '基礎から学ぶ',
    info: '全' + lessons.length + '単元・' + lessons.flatMap((l) => l.ids).length + '問',
    count: lessons.filter((l) => passed(s.value, l)).length,
    max: lessons.length,
  },
  {
    id: 'lab',
    label: '給与の実務演習',
    info: '16章・4ケース・総合実技',
    count: labs.filter((l) => passed(s.value, l)).length,
    max: labs.length,
  },
  {
    id: 'exam',
    label: '2級 模擬試験',
    info: '全3回・各40問 / 120分',
    count: new Set(s.value.results.map((r) => r.slug)).size,
    max: 3,
  },
])
function go() {
  if (s.value.session) location.hash = 'exam'
  else emit('start', target.value)
}
</script>
<template>
  <section class="hero">
    <div class="land" aria-hidden="true"></div>
    <img
      :src="total ? './study.webp' : './wave.webp'"
      alt="きゅーちゃん"
      class="mascot"
      :class="{ reading: !!total }"
    />
    <div class="hero-copy">
      <span class="badge row"
        ><Sun :size="17" />{{
          s.session
            ? '受験中の模試'
            : resume
              ? '前回のつづき'
              : target === 'review'
                ? '今日の復習'
                : '今日のレッスン'
        }}</span
      >
      <h1>
        {{ s.session ? examFor(s.session.slug)?.name : (task?.title ?? 'まちがえた問題に再挑戦') }}
      </h1>
      <p v-if="s.session">制限時間は中断中も進みます。解答状況を確認しましょう。</p>
      <p v-else-if="!total && !resume">5問で明細を読み、振込額が合うか確かめよう。</p>
      <p v-else-if="resume">
        {{ resume.ids.length }}問中 {{ resume.index + 1 }}問目から再開できます。
      </p>
      <p v-else>
        {{ task ? task.ids.length + '問に挑戦しましょう。' : missed + '問を解き直しましょう。' }}
      </p>
      <div class="row hero-action">
        <button class="primary" @click="go">
          {{
            s.session
              ? '模試に戻る'
              : resume
                ? 'つづきから'
                : target === 'review'
                  ? '復習をはじめる'
                  : '学習をはじめる'
          }}
          <ArrowRight :size="20" />
        </button>
        <small v-if="!s.session && task" class="row"
          ><Clock3 :size="16" />約{{
            Math.ceil(
              task.ids.length *
                (task.id.startsWith('chapter-') ? 1.5 : labs.includes(task) ? 2 : 0.6),
            )
          }}分</small
        >
      </div>
    </div>
  </section>
  <div class="home-grid">
    <section>
      <h2 class="row section-title"><BookOpen />学習コース</h2>
      <div class="courses">
        <a v-for="c in courses" :key="c.id" :href="'#' + c.id" class="course">
          <img :src="'./' + c.id + '.svg'" alt="" />
          <div>
            <h3>{{ c.label }}</h3>
            <small>{{ c.info }}</small>
          </div>
          <span class="meter"
            ><small>{{ c.count }} / {{ c.max }}</small
            ><progress :max="c.max" :value="c.count"
          /></span>
          <ChevronRight :size="21" />
        </a>
      </div>
    </section>
    <aside>
      <div class="row between section-title">
        <h2 class="row"><ChartNoAxesColumn />学習記録</h2>
        <a href="#record" class="row">詳細 <ChevronRight :size="16" /></a>
      </div>
      <div class="stats">
        <div class="numbers">
          <div>
            <small>学習日数</small><b>{{ Object.keys(s.days).length }}<small>日</small></b>
          </div>
          <div>
            <small>解答数</small><b>{{ total }}<small>問</small></b>
          </div>
          <div>
            <small>正答率</small><b>{{ rate }}<small>%</small></b>
          </div>
        </div>
        <div class="week">
          <div
            v-for="(d, i) in week"
            :key="d.key"
            :title="d.key + '　' + d.num + '問'"
            :class="{ today: i === 6, done: d.num }"
          >
            {{ i === 6 ? '今日' : d.label }}<span><Check v-if="d.num" :size="16" /></span>
          </div>
        </div>
        <a href="#review" class="row review-link"
          ><RotateCcw :size="19" />復習リスト<b>{{ missed }}問</b><ChevronRight :size="17"
        /></a>
      </div>
    </aside>
  </div>
</template>
