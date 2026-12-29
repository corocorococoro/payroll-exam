import bank from './data/question-bank.json' with { type: 'json' }
import curriculum from './data/learning-curriculum.json' with { type: 'json' }
import chapters from './data/payroll-path.json' with { type: 'json' }
import practice from './data/payroll-practice.json' with { type: 'json' }
import sheets from './data/reference-sheets-2026.json' with { type: 'json' }

export type Table = { title: string; headers: string[]; rows: (string | number)[][] }
export type Question = {
  id: string
  lesson?: string
  prompt: string
  options?: { key: string; text: string }[]
  unit?: string
  answer: string
  explanation: string
  feedback?: Record<string, string | null | undefined> | null
  refs?: string[]
  sources?: string[]
  documents?: Table[]
  intro?: string
}
export type Lesson = { id: string; section: string; title: string; hint: string; ids: string[] }
export const sections = curriculum.sections
export const lessons: Lesson[] = curriculum.modules.map((m) => ({
  id: m.slug,
  section: m.section,
  title: m.name,
  hint: m.memory_tip,
  ids: m.question_source_ids,
}))
export const questions: Record<string, Question> = Object.fromEntries(
  bank.questions.map((q) => [
    q.id,
    {
      id: q.id,
      prompt: q.question_text,
      options: q.choices ?? undefined,
      lesson: q.lesson,
      unit: q.choices ? undefined : (q.unit ?? '円'),
      answer: q.answer.choice ?? String(q.answer.value),
      explanation: q.explanation,
      feedback: q.distractor_feedback,
      refs: q.reference_sheet_slugs ?? [],
      sources: q.source_keys,
    },
  ]),
)
export const labs: Lesson[] = [...chapters, ...practice].map((item) => ({
  id: item.id,
  section: item.id.startsWith('chapter-') ? 'path' : item.id === 'final-check' ? 'final' : 'cases',
  title: item.title,
  hint: item.intro,
  ids: item.tasks.map((t, index) => {
    const id = item.id + '-' + index
    questions[id] = {
      id,
      prompt: t.prompt,
      documents:
        item.id === 'correction' && index === 0
          ? item.documents
              .slice(0, 1)
              .map((d) => ({ ...d, rows: d.rows.filter((row) => row[0] !== '訂正承認後') }))
          : item.documents,
      intro: item.intro,
      sources: item.sources,
      options: t.options?.map((text, i) => ({ key: String.fromCharCode(65 + i), text })),
      unit: t.unit,
      answer: t.options ? String.fromCharCode(65 + t.options.indexOf(t.answer)) : t.answer,
      explanation: t.explanation,
    }
    return id
  }),
}))
export const byId: Record<string, Lesson> = Object.fromEntries(
  [...lessons, ...labs].map((m) => [m.id, m]),
)
export const sheetsById = Object.fromEntries(
  sheets.map((s) => {
    const c = s.content
    const tax = c.type === 'tax_table'
    const rows = tax
      ? c.rows.map((r) => {
          if (Array.isArray(r)) throw Error(s.slug)
          return [r.min, r.max, ...Object.values(r.by_dependents)]
        })
      : (c.rows as string[][])
    const tables: Table[] = [
      {
        title: s.name,
        headers: c.columns ?? ['以上（円）', '未満（円）', '扶養0人', '1人', '2人'],
        rows,
      },
      ...(c.example_rows ?? []).map((r) => ({ title: r.title, headers: r.columns, rows: r.rows })),
    ]
    return [
      s.slug,
      { name: s.name, tables, notes: [...(c.note ? [c.note] : []), ...(c.notes ?? [])] },
    ]
  }),
)
export function numeric(value: string) {
  const raw = value.normalize('NFKC').trim()
  return /^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(raw)
    ? raw.replaceAll(',', '').replace(/^0+(?=\d)/, '')
    : ''
}
export function isRight(q: Question, value: string) {
  return !!value && q.answer === (q.options ? value : numeric(value))
}
export function displayAnswer(q: Question, value: string) {
  return q.options
    ? (q.options.find((o) => o.key === value)?.text ?? '未回答')
    : numeric(value)
      ? Number(numeric(value)).toLocaleString('ja-JP') + q.unit
      : '未回答'
}
