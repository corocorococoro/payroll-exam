import { byId, questions, isRight, numeric, type Lesson, type Question } from './catalog.ts'
import { type ExamSession, type ExamResult, isExamSession, isExamResult, examFor } from './exam.ts'

export type Run = {
  draft?: Record<string, string>
  ids: string[]
  index: number
  input: string
  checked: boolean
  correct: number
}
export type Progress = {
  version: 2
  runs: Record<string, Run>
  completed: Record<string, number>
  finalAnswers?: Record<string, string>
  recent: string
  answers: Record<string, { right: number; total: number; missed: boolean }>
  days: Record<string, number>
  session: ExamSession | null
  results: ExamResult[]
}
export function empty(): Progress {
  return {
    version: 2,
    runs: {},
    completed: {},
    recent: '',
    answers: {},
    days: {},
    session: null,
    results: [],
  }
}
export function start(s: Progress, key: string) {
  if (!s.runs[key]) {
    const ids = key === 'review' ? mistakes(s) : byId[key].ids
    if (!ids.length) return
    s.runs[key] = { ids, index: 0, input: '', checked: false, correct: 0 }
    if (key === 'final-check') s.runs[key].draft = {}
  }
  s.recent = key
}
export function dayKey(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}
function record(s: Progress, id: string, answer: string) {
  const ok = isRight(questions[id], answer)
  const a = (s.answers[id] ??= { total: 0, right: 0, missed: false })
  a.missed = !ok
  a.total++
  if (ok) a.right++
  const today = dayKey()
  s.days[today] = (s.days[today] ?? 0) + 1
  return ok
}
function validInput(q: Question, input: string) {
  return q.options ? q.options.some((o) => o.key === input) : !!numeric(input)
}
export function check(s: Progress, key: string) {
  const r = s.runs[key]
  if (!r || r.draft || r.checked || !r.input || !validInput(questions[r.ids[r.index]], r.input))
    return
  r.checked = true
  if (record(s, r.ids[r.index], r.input)) r.correct++
}
export function advance(s: Progress, key: string) {
  const r = s.runs[key]
  if (!r?.checked || r.draft) return
  if (r.index + 1 === r.ids.length) {
    if (key !== 'review') s.completed[key] = Math.max(r.correct, s.completed[key] ?? 0)
    delete s.runs[key]
    s.recent = Object.keys(s.runs).at(-1) ?? ''
    return { key, total: r.ids.length, correct: r.correct }
  }
  r.index++
  r.input = ''
  r.checked = false
}
export function passed(s: Progress, lesson: Lesson) {
  return s.completed[lesson.id] === lesson.ids.length
}
// The candidate may revise earlier figures without seeing intermediate answers.
export function moveFinal(s: Progress, index: number) {
  const r = s.runs['final-check']
  if (!r?.draft || !Number.isInteger(index) || index < 0 || index >= r.ids.length) return
  if (index > r.index && (index !== r.index + 1 || !validInput(questions[r.ids[r.index]], r.input)))
    return
  r.draft[r.ids[r.index]] = r.input
  r.index = index
  r.input = r.draft[r.ids[index]] ?? ''
}
export function submitFinal(s: Progress) {
  const key = 'final-check',
    r = s.runs[key]
  if (!r?.draft || r.index !== r.ids.length - 1) return
  const answers = { ...r.draft, [r.ids[r.index]]: r.input }
  if (!r.ids.every((id) => validInput(questions[id], answers[id] ?? ''))) return
  const correct = r.ids.filter((id) => record(s, id, answers[id])).length
  s.finalAnswers = answers
  s.completed[key] = Math.max(correct, s.completed[key] ?? 0)
  delete s.runs[key]
  s.recent = Object.keys(s.runs).at(-1) ?? ''
  return { key, total: r.ids.length, correct }
}
export function mistakes(s: Progress) {
  return Object.keys(s.answers).filter((id) => s.answers[id].missed)
}
export function finishExam(s: Progress, r: ExamResult) {
  if (!s.session || s.session.slug !== r.slug) return
  for (const { question_id: id } of examFor(r.slug)!.questions) record(s, id, r.answers[id] ?? '')
  s.session = null
  s.results.unshift(r)
}
const count = (x: number) => Number.isSafeInteger(x) && x >= 0
const object = (x: unknown) => x !== null && typeof x === 'object' && !Array.isArray(x)
export function validProgress(x: unknown): x is Progress {
  const s = x as Progress
  const known = (id: string) => Object.hasOwn(questions, id)
  if (
    !object(s) ||
    s.version !== 2 ||
    (s.finalAnswers !== undefined &&
      (!object(s.finalAnswers) ||
        !byId['final-check'].ids.every(
          (id) =>
            typeof s.finalAnswers![id] === 'string' &&
            validInput(questions[id], s.finalAnswers![id]),
        ))) ||
    typeof s.recent !== 'string' ||
    ![s.completed, s.runs, s.answers, s.days].every(object) ||
    !(s.session === null || isExamSession(s.session)) ||
    !Array.isArray(s.results) ||
    !s.results.every(isExamResult)
  )
    return false
  if (s.recent !== '' && !Object.hasOwn(s.runs, s.recent)) return false
  return (
    Object.entries(s.completed).every(
      ([id, n]) => Object.hasOwn(byId, id) && count(n) && n <= byId[id].ids.length,
    ) &&
    Object.entries(s.days).every(([key, n]) => /^\d{4}-\d\d-\d\d$/.test(key) && count(n)) &&
    Object.entries(s.answers).every(
      ([id, a]) =>
        known(id) &&
        object(a) &&
        count(a.total) &&
        count(a.right) &&
        a.right <= a.total &&
        typeof a.missed === 'boolean',
    ) &&
    Object.entries(s.runs).every(
      ([key, r]) =>
        object(r) &&
        Array.isArray(r.ids) &&
        r.ids.every(known) &&
        (key === 'review'
          ? new Set(r.ids).size === r.ids.length
          : Object.hasOwn(byId, key) && JSON.stringify(r.ids) === JSON.stringify(byId[key].ids)) &&
        (key === 'final-check'
          ? object(r.draft) &&
            !r.checked &&
            r.correct === 0 &&
            Object.entries(r.draft!).every(
              ([id, v]) => r.ids.includes(id) && typeof v === 'string',
            ) &&
            r.ids.slice(0, r.index).every((id) => validInput(questions[id], r.draft![id] ?? ''))
          : r.draft === undefined) &&
        count(r.index) &&
        r.index < r.ids.length &&
        typeof r.input === 'string' &&
        typeof r.checked === 'boolean' &&
        (!r.checked || validInput(questions[r.ids[r.index]], r.input)) &&
        count(r.correct) &&
        r.correct <= r.index + Number(r.checked),
    )
  )
}
