<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { ArrowLeft, ArrowRight, Clock3, Flag, Grid2x2, X } from '@lucide/vue'
import QuestionBody from './QuestionBody.vue'
import { questions, isRight, byId } from './catalog'
import exams from './data/mock-exams.json'
import { examFor, scoreExam, reviewLessons, type ExamSession, type ExamResult } from './exam'

const props = defineProps<{ examId: string; session: ExamSession | null; results: ExamResult[] }>()
const emit = defineEmits<{
  save: [s: ExamSession | null]
  finish: [r: ExamResult]
  study: [id: string]
  leave: []
}>()

const selected = ref(props.examId)
const result = ref<ExamResult | null>(null)
const reviewed = ref(0)
const expired = ref(false)
const dialog = ref<HTMLDialogElement>()
const questionPanel = ref<HTMLElement>()
const confirming = ref(false)
const now = ref(Date.now())

const exam = computed(() => examFor(props.session?.slug ?? result.value?.slug ?? selected.value))
const items = computed(() => exam.value?.questions ?? [])
const index = computed(() => props.session?.index ?? reviewed.value)
const item = computed(() => items.value[index.value])
const answers = computed(() => props.session?.answers ?? result.value?.answers ?? {})
const missing = computed(() => items.value.filter((q) => !answers.value[q.question_id]))
const flags = computed(() => props.session?.flags ?? [])
const wrong = computed(() =>
  result.value
    ? items.value.filter(({ question_id: id }) => !isRight(questions[id]!, answers.value[id] ?? ''))
    : [],
)
const retry = computed(() =>
  props.results.some((r) => r.slug === result.value?.slug && r.finished < result.value.finished),
)
const priorities = computed(() => reviewLessons(wrong.value))
const seconds = computed(() =>
  Math.max(0, Math.ceil(((props.session?.ends ?? now.value) - now.value) / 1000)),
)
const clock = computed(() =>
  [Math.floor(seconds.value / 60), seconds.value % 60]
    .map((t) => String(t).padStart(2, '0'))
    .join(':'),
)

function top() {
  dialog.value?.close()
  window.scrollTo(0, 0)
}
function select(slug: string) {
  selected.value = slug
  expired.value = false
  result.value = null
  top()
}
watch(
  () => props.examId,
  (slug) => {
    if (!props.session) select(slug)
  },
)

function begin() {
  if (!exam.value || props.session) return
  now.value = Date.now()
  emit('save', {
    slug: exam.value.slug,
    ends: now.value + exam.value.time_limit_minutes * 60_000,
    index: 0,
    flags: [],
    answers: {},
  })
  top()
}
function showResult(r: ExamResult, timedOut = false) {
  result.value = r
  expired.value = timedOut
  reviewed.value = (wrong.value[0]?.position ?? 1) - 1
  top()
}
function finish() {
  const s = props.session
  if (!s || result.value) return
  const finished = Math.min(Date.now(), s.ends)
  const r = {
    slug: s.slug,
    finished,
    score: scoreExam(s.slug, s.answers),
    answers: { ...s.answers },
  }
  showResult(r, finished === s.ends)
  emit('finish', r)
}
function tick() {
  if (!props.session) return
  now.value = Date.now()
  if (now.value >= props.session.ends) finish()
}
let timer: number
onMounted(() => {
  tick()
  timer = window.setInterval(tick, 1000)
  document.addEventListener('visibilitychange', tick)
})
onUnmounted(() => {
  window.clearInterval(timer)
  document.removeEventListener('visibilitychange', tick)
})

function update(changes: Partial<ExamSession>) {
  if (!props.session || result.value) return
  if (Date.now() >= props.session.ends) return finish()
  emit('save', { ...props.session, ...changes })
}
function answer(value: string) {
  if (item.value) update({ answers: { ...answers.value, [item.value.question_id]: value } })
}
function flag(id: string) {
  update({
    flags: flags.value.includes(id) ? flags.value.filter((f) => f !== id) : [...flags.value, id],
  })
}
function go(i: number) {
  if (i < 0 || i >= items.value.length) return
  if (result.value) {
    reviewed.value = i
    dialog.value?.close()
    nextTick(() => questionPanel.value?.scrollIntoView())
  } else {
    update({ index: i })
    top()
  }
}
function browse(submit = false) {
  confirming.value = submit
  dialog.value?.showModal()
  nextTick(() => dialog.value?.querySelector('.current')?.scrollIntoView({ block: 'nearest' }))
}
function state(id: string) {
  if (!answers.value[id]) return '未回答'
  if (!result.value) return '回答済み'
  return isRight(questions[id]!, answers.value[id]) ? '正解' : '不正解'
}
</script>

<template>
  <section class="exam stack">
    <template v-if="!session && !result">
      <div>
        <button v-if="exam" class="link row" @click="select('')">
          <ArrowLeft :size="16" /> 模試一覧
        </button>
        <p v-else class="eyebrow">給与計算実務能力検定 2級</p>
        <h1>{{ exam?.name ?? '模擬試験' }}</h1>
        <p class="muted">全40問 ・ 120分 ・ 合格基準70点</p>
      </div>
      <div v-if="exam" class="panel stack">
        <h2>時間を計って、本番の練習</h2>
        <p>知識35問は各2点、計算5問は各6点です。解答は提出まで変更できます。</p>
        <p class="muted">
          独自作成の模試です。教材は2026年9月基準で、税額表は令和8年分です。<a
            href="https://fos.or.jp/shikaku/pc2/"
            target="_blank"
            rel="noopener"
            >2027年3月試験の法令基準日</a
          >は2027年1月1日です。改正点は受験回の公式教材で確認してください。
        </p>
        <p class="notice">
          中断しても残り時間は減ります。制限時間を過ぎたら、回答済みの内容で自動採点します。
        </p>
        <button class="primary" @click="begin">模試を始める</button>
      </div>
      <template v-else>
        <div v-for="paper in exams" :key="paper.slug" class="panel row between">
          <div>
            <h2>第{{ paper.sort_order }}回</h2>
            <p class="muted">
              {{
                results.find((r) => r.slug === paper.slug)
                  ? '前回 ' + results.find((r) => r.slug === paper.slug)?.score + '点'
                  : '未受験'
              }}
            </p>
          </div>
          <button
            class="secondary"
            :aria-label="paper.name + 'の開始前の確認'"
            @click="select(paper.slug)"
          >
            受験する <ArrowRight :size="16" />
          </button>
        </div>
        <div v-if="results.length" class="panel stack">
          <h2>受験履歴</h2>
          <button
            v-for="r in results"
            :key="r.finished"
            class="row between history"
            @click="showResult(r)"
          >
            <span
              >第{{ examFor(r.slug)?.sort_order }}回
              <small>{{ new Date(r.finished).toLocaleDateString('ja-JP') }}</small></span
            >
            <strong>{{ r.score }}点 <ArrowRight :size="16" /></strong>
          </button>
        </div>
      </template>
    </template>

    <template v-else-if="exam && item">
      <div v-if="result" class="panel stack">
        <div class="row between">
          <span class="eyebrow"
            >第{{ exam.sort_order }}回 ・ {{ expired ? '時間終了で自動採点' : '採点結果' }}</span
          >
          <button class="link" @click="select('')">模試一覧へ</button>
        </div>
        <h1>
          <strong>{{ result.score }}点</strong>　{{
            result.score >= exam.passing_score
              ? '合格基準を達成'
              : 'あと' + (exam.passing_score - result.score) + '点で合格基準'
          }}
        </h1>
        <p>
          {{ retry ? '再挑戦' : '初回' }}　知識
          {{ 70 - wrong.filter((q) => q.points === 2).length * 2 }} / 70点　計算
          {{ 30 - wrong.filter((q) => q.points === 6).length * 6 }} / 30点
        </p>
        <p>
          正解 {{ items.length - wrong.length }}問　不正解
          {{ wrong.length - missing.length }}問　未回答 {{ missing.length }}問
        </p>
        <div v-if="wrong.length" class="stack">
          <details v-if="priorities.length">
            <summary>失点が多い単元から練習する</summary>
            <button
              v-for="[id, points] in priorities"
              :key="id"
              class="row link"
              @click="emit('study', id)"
            >
              {{ byId[id].title }}（{{ points }}点分）→
            </button>
          </details>
          <p class="muted">不正解・未回答の問題を選んで解説を確認できます。</p>
          <div class="row wrap">
            <button
              v-for="q in wrong"
              :key="q.position"
              class="number"
              :class="{ current: index + 1 === q.position }"
              @click="go(q.position - 1)"
            >
              問{{ q.position }}
            </button>
          </div>
        </div>
      </div>
      <div v-else class="row between bar">
        <strong>第{{ exam.sort_order }}回</strong>
        <span
          class="row time"
          :class="{ urgent: seconds <= 300 }"
          role="timer"
          :aria-label="'残り' + clock"
        >
          <Clock3 :size="17" /> {{ clock }}
        </span>
        <button class="link" @click="emit('leave')">中断する</button>
      </div>

      <div ref="questionPanel" class="panel stack question-panel">
        <div class="row between wrap">
          <strong
            >問{{ item.position }} / {{ items.length }}　<small>{{ item.points }}点</small></strong
          >
          <button
            v-if="session"
            class="row link"
            :aria-pressed="flags.includes(item.question_id)"
            @click="flag(item.question_id)"
          >
            <Flag :size="16" :fill="flags.includes(item.question_id) ? 'currentColor' : 'none'" />
            {{ flags.includes(item.question_id) ? '見直し中' : '見直す' }}
          </button>
          <strong v-else>{{ state(item.question_id) }}</strong>
        </div>
        <QuestionBody
          :key="item.question_id + (result ? '-result' : '')"
          :q="questions[item.question_id]!"
          :model-value="answers[item.question_id] ?? ''"
          :revealed="!!result"
          :exam="!result"
          @update:model-value="answer"
        />
        <div class="row between">
          <button class="secondary" :disabled="index === 0" @click="go(index - 1)">前へ</button>
          <button v-if="item.position < items.length" class="primary" @click="go(index + 1)">
            次の問題 <ArrowRight :size="16" />
          </button>
          <button v-else-if="session" class="primary" @click="browse(true)">提出の確認</button>
          <button v-else class="primary" @click="select('')">模試一覧へ</button>
        </div>
      </div>
      <div class="row between wrap">
        <button class="row link" @click="browse()"><Grid2x2 :size="17" /> 問題一覧</button>
        <span v-if="session" class="muted">未回答 {{ missing.length }}問</span>
        <button v-if="session && item.position < items.length" class="link" @click="browse(true)">
          提出の確認
        </button>
      </div>

      <dialog ref="dialog" aria-labelledby="exam-dialog-title">
        <div class="stack">
          <div class="row between">
            <h2 id="exam-dialog-title">{{ confirming ? '提出しますか？' : '問題一覧' }}</h2>
            <button class="link" aria-label="閉じる" @click="dialog?.close()">
              <X :size="20" />
            </button>
          </div>
          <p v-if="session">
            未回答 {{ missing.length }}問　見直し {{ flags.length }}問　残り {{ clock }}
          </p>
          <p v-if="confirming" class="notice">未回答は0点です。提出後は変更できません。</p>
          <p v-else class="muted">
            {{
              result
                ? '緑は正解、赤は不正解、白は未回答です。'
                : '青は回答済み、白は未回答、旗は見直す問題です。'
            }}
          </p>
          <div class="grid" :class="{ compact: confirming }">
            <button
              v-for="q in items"
              :key="q.position"
              class="number"
              :class="[state(q.question_id), { current: q.position === item.position }]"
              :aria-label="
                '問' +
                q.position +
                ' ' +
                state(q.question_id) +
                (flags.includes(q.question_id) ? ' 見直し' : '')
              "
              @click="go(q.position - 1)"
            >
              {{ q.position
              }}<Flag v-if="flags.includes(q.question_id)" :size="12" fill="currentColor" />
            </button>
          </div>
          <button v-if="confirming" class="primary" @click="finish">提出して採点</button>
          <button class="secondary" @click="dialog?.close()">問題に戻る</button>
        </div>
      </dialog>
    </template>
  </section>
</template>

<style scoped>
.exam {
  font-variant-numeric: tabular-nums;
}
.exam h1 {
  font-size: clamp(20px, 4vw, 27px);
}
.exam h1 strong {
  color: var(--blue);
}
.exam h2 {
  font-size: 18px;
}
.exam small {
  color: var(--muted);
}
.between {
  justify-content: space-between;
}
.wrap {
  flex-wrap: wrap;
  gap: 8px;
}
.link,
.history {
  color: var(--blue);
  background: none;
  border: 0;
  font-weight: 700;
  padding: 0;
  min-height: 44px;
  font-size: 14px;
}
.link {
  gap: 6px;
}
.history {
  border-bottom: 1px solid var(--line);
  text-align: left;
}
.history strong {
  display: flex;
  align-items: center;
  gap: 8px;
}
.bar {
  background: white;
  padding: 6px 14px;
  border-radius: 15px;
  border: 1px solid var(--line);
  position: sticky;
  top: 4px;
  z-index: 3;
  font-size: 15px;
}
.time {
  color: var(--blue);
  font-weight: 800;
  gap: 6px;
}
.urgent {
  color: #ac371d;
}
.notice {
  background: #fff6e1;
  color: #764312;
  padding: 12px 16px;
  border-radius: 12px;
  font-size: 14px;
}
dialog {
  width: min(570px, 96vw);
  margin: auto;
  border-radius: 20px;
  padding: clamp(14px, 3vw, 24px);
  border: none;
  color: var(--ink);
  max-height: 94dvh;
}
.question-panel {
  scroll-margin-top: 88px;
}
dialog::backdrop {
  background: #10264880;
}
.grid {
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 7px;
}
.grid.compact {
  max-height: 35dvh;
  padding: 3px;
  overflow-y: auto;
}
.number {
  min-height: 42px;
  background: white;
  border-radius: 9px;
  padding: 5px;
  border: 1px solid var(--line);
  position: relative;
  font-size: 14px;
  font-weight: 700;
  color: var(--ink);
}
.number svg {
  position: absolute;
  top: 2px;
  right: 1px;
  color: #ab5404;
}
.回答済み {
  background: #e9f2ff;
  color: var(--blue);
}
.正解 {
  background: #e1f6ed;
  color: #086440;
}
.不正解 {
  background: #ffedeb;
  color: #ac371d;
}
.current {
  box-shadow: 0 0 0 2px var(--blue);
}
@media (max-width: 470px) {
  .grid {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }
  .exam .panel {
    padding: 16px;
  }
}
</style>
