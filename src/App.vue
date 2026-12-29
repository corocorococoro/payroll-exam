<script setup lang="ts">
import { computed, onMounted, ref, nextTick, watch } from 'vue'
import {
  House,
  BookOpen,
  BriefcaseBusiness,
  ClipboardList,
  ChartNoAxesColumn,
  ArrowRight,
  ChevronRight,
  ArrowLeft,
  CircleCheck,
  HardDrive,
  RotateCcw,
  Check,
} from '@lucide/vue'
import { ready, state as s, warning, saving } from './storage'
import {
  start,
  check,
  advance,
  mistakes,
  finishExam,
  moveFinal,
  submitFinal,
  passed,
} from './study'
import {
  byId,
  lessons,
  labs,
  questions,
  sections,
  numeric,
  isRight,
  displayAnswer,
} from './catalog'
import { registerOffline } from './offline'
import Home from './Home.vue'
import Exam from './Exam.vue'
import RecordPage from './Record.vue'
import QuestionBody from './QuestionBody.vue'
const nav = [
  ['home', 'ホーム', House],
  ['learn', '学ぶ', BookOpen],
  ['lab', '実務', BriefcaseBusiness],
  ['exam', '模試', ClipboardList],
  ['record', '記録', ChartNoAxesColumn],
] as const
const offline = ref(false)
const path = ref(location.hash.slice(1) || 'home')
const result = ref<ReturnType<typeof advance>>()
const key = computed(() => path.value.split('/')[1] ?? '')
const parent = (k: string) =>
  k === 'review' ? 'review' : labs.some((l) => l.id === k) ? 'lab' : 'learn'
const page = computed(() => path.value.split('/')[0])
const active = computed(() =>
  page.value === 'play' || page.value === 'done' ? parent(key.value) : page.value,
)
const run = computed(() => s.value.runs[key.value])
const lesson = computed(() => byId[key.value])
const q = computed(() => run.value && questions[run.value.ids[run.value.index]])
const missed = computed(() => mistakes(s.value))
const task = computed(() => run.value?.ids[run.value.index])
const valid = computed(() =>
  q.value?.options ? !!run.value.input : !!numeric(run.value?.input ?? ''),
)
const groups = computed(() =>
  page.value === 'lab'
    ? [
        { name: '給与実務の基本', slug: 'path', items: labs.filter((l) => l.section === 'path') },
        {
          name: '月次給与のケース演習',
          slug: 'cases',
          items: labs.filter((l) => l.section === 'cases'),
        },
        {
          name: '総合実技・一括採点',
          slug: 'final',
          items: labs.filter((l) => l.section === 'final'),
        },
      ]
    : sections.map((x) => ({ ...x, items: lessons.filter((m) => m.section === x.slug) })),
)
const nextLesson = computed(() => {
  const list = active.value === 'lab' ? labs : lessons
  return key.value === 'review' ? undefined : list[list.findIndex((l) => l.id === key.value) + 1]
})
function revisit(index: number) {
  moveFinal(s.value, index)
  top()
}
function lastFinal() {
  const ids = byId['final-check'].ids
  result.value = {
    key: 'final-check',
    total: ids.length,
    correct: ids.filter((id) => isRight(questions[id], s.value.finalAnswers![id])).length,
  }
  location.hash = 'done/final-check'
}
function home() {
  location.hash = 'home'
}
function top() {
  window.scrollTo(0, 0)
}
function validateRoute() {
  if (!ready.value) return
  if (
    (page.value === 'play' && !Object.hasOwn(s.value.runs, key.value)) ||
    (page.value === 'done' && result.value?.key !== key.value)
  ) {
    path.value = parent(key.value)
    history.replaceState(null, '', '#' + path.value)
  }
}
onMounted(() => {
  registerOffline().then((ok) => (offline.value = ok))
  window.addEventListener('hashchange', () => {
    path.value = location.hash.slice(1) || 'home'
    validateRoute()
    top()
  })
})
watch(ready, validateRoute)
function open(id: string) {
  start(s.value, id)
  if (s.value.runs[id]) location.hash = 'play/' + id
}
async function submit() {
  const r = run.value
  if (!r) return
  if (r.draft) {
    if (!valid.value) return
    if (r.index + 1 < r.ids.length) moveFinal(s.value, r.index + 1)
    else {
      result.value = submitFinal(s.value)
      if (result.value) location.replace('#done/final-check')
    }
    top()
    return
  }
  if (!r.checked) {
    if (!valid.value) return
    check(s.value, key.value)
    await nextTick()
    document.querySelector('.explain')?.scrollIntoView({ block: 'center' })
    return
  }
  result.value = advance(s.value, key.value)
  if (result.value) location.replace('#done/' + key.value)
  await nextTick()
  top()
}
</script>
<template>
  <header class="site-head">
    <div class="container head-inner">
      <a class="brand" href="#home" aria-label="きゅーよ！ ホーム"
        ><img src="/logo.svg" alt="" />きゅーよ<span>!</span></a
      >
      <nav aria-label="メインメニュー">
        <a
          v-for="[id, name, icon] in nav"
          :key="id"
          :aria-current="active === id ? 'page' : undefined"
          :href="'#' + id"
          ><component :is="icon" :size="20" />{{ name }}</a
        >
      </nav>
      <a class="row device" href="#record"
        ><HardDrive :size="17" />{{ warning ? '一時モード' : saving }}</a
      >
    </div>
  </header>
  <main v-if="ready" class="container" :class="{ narrow: page !== 'home' }">
    <p v-if="warning" class="warning" role="alert">
      {{ warning }} <a href="#record">記録を開く</a>
    </p>
    <template v-if="page === 'learn' || page === 'lab'">
      <div class="stack">
        <h1>{{ page === 'learn' ? '基礎から学ぶ' : '給与の実務演習' }}</h1>
        <p v-if="page === 'lab'" class="warning">
          架空の資料で、勤怠の確認から振込・納付までを練習します。各演習は全問正解で完了。総合実技は10問まとめて採点します。
        </p>
        <p v-else class="muted">
          各単元の最後は数値を自分で入力します。全問正解で単元が完了し、誤答は<a href="#review"
            >復習リスト</a
          >に残ります。
        </p>
        <button v-if="page === 'lab' && s.finalAnswers" class="secondary" @click="lastFinal">
          総合実技の直近の採点を見る
        </button>
        <details
          v-for="(group, i) in groups"
          :key="group.slug"
          class="panel group"
          :open="i === 0 || group.items.some((m) => !!s.runs[m.id])"
        >
          <summary>
            <span>{{ group.name }}</span
            ><small
              >{{ group.items.filter((m) => passed(s, m)).length }} /
              {{ group.items.length }}</small
            >
          </summary>
          <button
            v-for="(m, index) in group.items"
            :key="m.id"
            class="row line"
            @click="open(m.id)"
          >
            <span class="index" :class="{ passed: passed(s, m) }"
              ><Check v-if="passed(s, m)" :size="18" /><template v-else>{{
                String(index + 1).padStart(2, '0')
              }}</template></span
            >
            <span>{{ m.title }}</span
            ><small>{{
              s.runs[m.id]
                ? 'つづき'
                : s.completed[m.id] != null
                  ? '最高 ' + s.completed[m.id] + ' / ' + m.ids.length
                  : m.ids.length + '問'
            }}</small
            ><ChevronRight :size="17" />
          </button>
        </details>
      </div>
    </template>
    <template v-else-if="page === 'play' && run && q">
      <div class="stack">
        <div class="row between">
          <a :href="'#' + active" class="row close"><ArrowLeft :size="17" />中断する</a
          ><small>{{ run.index + 1 }} / {{ run.ids.length }} 問</small>
        </div>
        <article class="panel stack">
          <div>
            <span class="eyebrow">{{ lesson?.title ?? '復習' }}</span>
            <progress :value="run.index + Number(run.checked)" :max="run.ids.length" />
          </div>
          <p v-if="run.draft" class="muted">
            10問まとめて採点します。提出までは前の回答も修正できます。
          </p>
          <details v-if="run.draft && run.index" class="tip">
            <summary>ここまでの自分の回答を確認・修正</summary>
            <button
              v-for="(id, i) in run.ids.slice(0, run.index)"
              :key="id"
              class="line"
              @click="revisit(i)"
            >
              問{{ i + 1 }}　{{ displayAnswer(questions[id], run.draft[id] ?? '') }}
            </button>
          </details>
          <QuestionBody :key="task" :q="q" v-model="run.input" :revealed="run.checked" />
          <details
            v-if="active === 'learn' && lesson?.hint && !run.checked"
            :key="task + 'tip'"
            class="tip"
          >
            <summary>ヒントを見る</summary>
            <p>{{ lesson.hint }}</p>
          </details>
          <p v-if="!valid && run.input" class="warning">整数で入力してください。</p>
          <button
            v-if="run.draft && run.index > 0"
            class="secondary"
            @click="revisit(run.index - 1)"
          >
            前の回答を確認
          </button>
          <button
            class="primary"
            :disabled="!valid"
            :key="task + String(run.checked)"
            @click="submit"
          >
            {{
              run.draft
                ? run.index + 1 === run.ids.length
                  ? '10問を提出して採点'
                  : '次の問題'
                : run.checked
                  ? run.index + 1 === run.ids.length
                    ? '結果を見る'
                    : '次の問題'
                  : '答え合わせ'
            }}<ArrowRight :size="19" />
          </button>
        </article>
      </div>
    </template>
    <section v-else-if="page === 'done' && result" class="panel stack center">
      <img
        v-if="result.total === result.correct"
        src="/clap.webp"
        width="140"
        alt="拍手するきゅーちゃん"
      />
      <h1>{{ result.total }}問中 {{ result.correct }}問正解！</h1>
      <p>
        {{
          result.total === result.correct
            ? '全問正解です。おつかれさまでした！'
            : 'まちがえた問題は、復習リストに残しました。'
        }}
      </p>
      <template v-if="key === 'final-check' && s.finalAnswers">
        <details
          class="panel"
          style="text-align: left"
          v-for="(id, i) in lesson.ids"
          :key="id"
          :open="!isRight(questions[id], s.finalAnswers[id])"
        >
          <summary>
            問{{ i + 1 }}　{{ isRight(questions[id], s.finalAnswers[id]) ? '正解' : '要確認' }}　{{
              questions[id].prompt
            }}
          </summary>
          <p>あなたの回答　{{ displayAnswer(questions[id], s.finalAnswers[id]) }}</p>
          <QuestionBody
            :q="questions[id]"
            :model-value="s.finalAnswers[id]"
            revealed
            summary-only
          />
        </details>
      </template>
      <button v-if="lesson && result.total !== result.correct" class="primary" @click="open(key)">
        もう一度この{{ active === 'lab' ? '演習' : '単元' }}に挑戦
      </button>
      <button
        v-if="result.total !== result.correct && (missed.length || s.runs.review)"
        class="secondary"
        @click="open('review')"
      >
        復習する <RotateCcw :size="19" />
      </button>
      <button
        v-if="nextLesson && result.total === result.correct"
        class="secondary"
        @click="open(nextLesson.id)"
      >
        次へ　{{ nextLesson.title }} <ArrowRight :size="18" />
      </button>
      <a href="#home">ホームへ戻る</a>
    </section>
    <section v-else-if="page === 'review'" class="stack">
      <h1>復習リスト</h1>
      <div v-if="missed.length || s.runs.review" class="panel stack">
        <h2>あと {{ missed.length }} 問</h2>
        <p>正解した問題はリストから外れます。</p>
        <button class="primary" @click="open('review')">
          {{ s.runs.review ? 'つづきから' : '復習をはじめる' }} <ArrowRight :size="18" />
        </button>
        <p v-for="id in missed" :key="id" class="excerpt">{{ questions[id].prompt }}</p>
      </div>
      <div v-else class="panel stack center">
        <CircleCheck color="var(--green)" :size="40" />
        <h2>今のところ復習はありません</h2>
        <p>まちがえた問題や模試の未回答がここに集まります。</p>
        <a href="#learn" class="primary">単元を選ぶ</a>
      </div>
    </section>
    <Exam
      v-else-if="page === 'exam'"
      exam-id=""
      :session="s.session"
      :results="s.results"
      @save="s.session = $event"
      @finish="finishExam(s, $event)"
      @study="open"
      @leave="home"
    />
    <RecordPage v-else-if="page === 'record'" :offline="offline" />
    <Home v-else @start="open" />
    <footer>給与計算実務能力検定 2級対策（非公式）　<span>教材基準日 2026年9月1日</span></footer>
  </main>
  <main v-else class="container">教材を準備しています…</main>
</template>
