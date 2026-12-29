import exams from './data/mock-exams.json' with { type: 'json' }
import { questions, isRight } from './catalog.ts'

type Answers = Record<string, string>
export type ExamSession = {
  slug: string
  ends: number
  index: number
  answers: Answers
  flags: string[]
}
export type ExamResult = {
  slug: string
  finished: number
  score: number
  answers: Answers
}

export function examFor(slug: string) {
  return exams.find((e) => e.slug === slug)
}

export function scoreExam(slug: string, answers: Answers) {
  const exam = examFor(slug)
  if (!exam) throw new Error('模試が見つかりません。')
  return exam.questions.reduce(
    (score, { question_id: id, points }) =>
      score + (answers[id] && isRight(questions[id]!, answers[id]) ? points : 0),
    0,
  )
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return !!x && typeof x === 'object' && !Array.isArray(x)
}

function isTime(x: unknown): x is number {
  return typeof x === 'number' && Number.isSafeInteger(x) && x > 0 && x <= 8.64e15
}

function validAnswers(x: unknown, ids: string[]): x is Answers {
  return (
    isRecord(x) &&
    Object.entries(x).every(
      ([id, v]) =>
        ids.includes(id) && typeof v === 'string' && ['', 'A', 'B', 'C', 'D'].includes(v),
    )
  )
}

export function isExamSession(x: unknown): x is ExamSession {
  if (!isRecord(x) || typeof x.slug !== 'string') return false
  const ids = examFor(x.slug)?.questions.map((q) => q.question_id)
  return (
    !!ids &&
    isTime(x.ends) &&
    typeof x.index === 'number' &&
    Number.isInteger(x.index) &&
    x.index >= 0 &&
    x.index < ids.length &&
    validAnswers(x.answers, ids) &&
    Array.isArray(x.flags) &&
    x.flags.length === new Set(x.flags).size &&
    x.flags.every((id) => ids.includes(id))
  )
}

export function isExamResult(x: unknown): x is ExamResult {
  if (!isRecord(x) || typeof x.slug !== 'string') return false
  const ids = examFor(x.slug)?.questions.map((q) => q.question_id)
  return (
    !!ids &&
    isTime(x.finished) &&
    validAnswers(x.answers, ids) &&
    x.score === scoreExam(x.slug, x.answers)
  )
}

export function reviewLessons(errors: { question_id: string; points: number }[]) {
  const points = new Map<string, number>()
  for (const q of errors) {
    const id = questions[q.question_id].lesson
    if (id) points.set(id, (points.get(id) ?? 0) + q.points)
  }
  return [...points].sort((a, b) => b[1] - a[1]).slice(0, 3)
}
