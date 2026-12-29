import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lessons, labs, questions, isRight, numeric, sheetsById } from '../src/catalog.ts'
import {
  empty,
  start,
  check,
  advance,
  passed,
  moveFinal,
  submitFinal,
  validProgress,
  mistakes,
  finishExam,
} from '../src/study.ts'
import exams from '../src/data/mock-exams.json' with { type: 'json' }
import sources from '../src/data/official-sources.json' with { type: 'json' }
import { scoreExam, reviewLessons, isExamSession } from '../src/exam.ts'

test('すべての単元・演習が採点でき、資料・出典のリンクが揃っている', () => {
  const state = empty()
  const all = [...lessons, ...labs]
  assert.equal(lessons.flatMap((l) => l.ids).length, 160)
  assert.equal(labs.flatMap((l) => l.ids).length, 70)
  assert.equal(new Set(all.flatMap((l) => l.ids)).size, 230)
  for (const m of all) {
    start(state, m.id)
    for (const id of m.ids) {
      const q = questions[id]
      assert.ok(q.prompt && q.explanation && isRight(q, q.answer), id)
      for (const k of q.sources ?? []) assert.ok(sources[k]?.url, k)
      for (const slug of q.refs ?? []) assert.ok(sheetsById[slug], slug)
      if (q.options) assert.equal(q.options.filter((o) => isRight(q, o.key)).length, 1)
      const r = state.runs[m.id]
      r.input = q.answer
      if (m.id === 'final-check') {
        if (r.index < m.ids.length - 1) moveFinal(state, r.index + 1)
        else assert.equal(submitFinal(state).correct, 10)
        continue
      }
      check(state, m.id)
      check(state, m.id)
      assert.equal(state.answers[id].total, 1)
      advance(state, m.id)
    }
    assert.equal(state.completed[m.id], m.ids.length)
  }
  assert.ok(validProgress(state))
  assert.deepEqual(mistakes(state), [])
})
test('入力値は整数のみ受理', () => {
  assert.equal(numeric(' １２３，４５６ '), '123456')
  for (const x of ['', '-200', '1e3', '1,2', '1.2', '300円', '1 2']) assert.equal(numeric(x), '')
})
test('復習は再開でき、正答で一覧から外れる', () => {
  const s = empty()
  const key = lessons[0].id
  const id = lessons[0].ids[0]
  start(s, key)
  s.runs[key].input = 'A'
  check(s, key)
  assert.deepEqual(mistakes(s), [id])
  start(s, 'review')
  const saved = JSON.parse(JSON.stringify(s))
  assert.ok(validProgress(saved))
  saved.runs.review.input = questions[id].answer
  check(saved, 'review')
  assert.equal(advance(saved, 'review').correct, 1)
  assert.deepEqual(mistakes(saved), [])
  assert.equal(saved.runs[key].checked, true)
  saved.runs[key].ids[0] = 'invalid'
  assert.equal(validProgress(saved), false)
})
test('全模試の満点と提出処理の二重実行・改変データの拒否', () => {
  for (const exam of exams) {
    assert.equal(new Set(exam.questions.map((q) => q.question_id)).size, 40)
    const answers = Object.fromEntries(
      exam.questions.map((q) => [q.question_id, questions[q.question_id].answer]),
    )
    assert.equal(scoreExam(exam.slug, answers), 100)
    const s = empty()
    s.session = { slug: exam.slug, index: 0, flags: [], ends: Date.now(), answers: {} }
    assert.ok(isExamSession(s.session))
    const result = { slug: exam.slug, answers: {}, finished: Date.now(), score: 0 }
    finishExam(s, result)
    finishExam(s, result)
    assert.equal(s.results.length, 1)
    assert.equal(mistakes(s).length, 40)
    assert.ok(validProgress(s))
    s.results[0].score = 100
    assert.equal(validProgress(s), false)
  }
})
import curriculum from '../src/data/learning-curriculum.json' with { type: 'json' }

test('全28項目を配置。各単元は最後に数値を入力し、模試の設問は出さない', () => {
  const goals = new Set(curriculum.modules.flatMap((l) => l.objectives))
  assert.deepEqual(goals, new Set(Array.from({ length: 28 }, (_, i) => i + 1)))
  assert.equal(lessons.length, 30)
  for (const l of lessons) {
    assert.ok(questions[l.ids.at(-1)].unit)
    assert.ok(l.ids.every((id) => questions[id].lesson === l.id))
  }
  const bank = [
    ...lessons.flatMap((l) => l.ids),
    ...exams.flatMap((e) => e.questions.map((i) => i.question_id)),
  ]
  assert.equal(
    new Set(bank.map((id) => questions[id].prompt.normalize('NFKC').replace(/\s/g, ''))).size,
    280,
  )
  assert.equal(Object.keys(questions).length, 350)
  for (const id of bank) {
    const q = questions[id]
    assert.ok(lessons.some((l) => l.id === q.lesson))
    assert.ok(q.sources.length > 0 && q.sources.every((k) => sources[k]?.url), id)
    assert.ok(
      q.refs.every((k) => sheetsById[k]),
      id,
    )
    if (q.options) assert.equal(new Set(q.options.map((o) => o.text)).size, 4, id)
  }
})
test('各回の時間・配点・合格境界・正答の位置を検査する', () => {
  for (const e of exams) {
    assert.deepEqual([e.passing_score, e.time_limit_minutes], [70, 120])
    const a = {}
    for (const [i, row] of e.questions.entries()) {
      assert.equal(row.position, i + 1)
      assert.equal(row.points, i < 35 ? 2 : 6)
      const q = questions[row.question_id]
      assert.ok(q.options.some((c) => c.key === q.answer) && q.explanation)
      a[q.id] = q.answer
      if (i === 33) assert.equal(scoreExam(e.slug, a), 68)
      if (i === 34) assert.equal(scoreExam(e.slug, a), 70)
    }
    for (const k of 'ABCD') assert.equal(Object.values(a).filter((v) => v === k).length, 10)
  }
})
function tax(base, n) {
  const rows = sheetsById['gensen-getsugaku'].tables[0].rows.filter(
    (r) => r[0] <= base && r[1] > base,
  )
  assert.equal(rows.length, 1)
  return rows[0][n + 2]
}
test('模試の全計算問題を別の式から照合する', () => {
  const expected = [
    (288000 / 160) * 1.25 * 4,
    1600 * 1.5 * (1.25 + 1.5),
    tax(309200 - 7200 - 45000, 1),
    (294000 * 5) / 1000,
    315000 - 45700 - tax(305600 - 45700, 0) - 12300,
    12800 * 0.6 - 5100,
    Math.floor((450125 * 6126) / 100000),
    (1800 * 430) / 100,
    (310000 * 19) / 20,
    (628000 * 183) / 2000,
    tax(294500 + 1600 - 41000, 2),
    288000 - 1800 * 8.75,
    (340000 * 30) / 200,
    2000 * (1.25 + 1.5 * 2),
    420000 - 62000 - 14620,
  ]
  assert.deepEqual(
    exams.flatMap((e) =>
      e.questions.slice(35).map(({ question_id: id }) => {
        const q = questions[id]
        return Number(
          q.options
            .find((o) => o.key === q.answer)
            .text.replaceAll(',', '')
            .replace('円', ''),
        )
      }),
    ),
    expected,
  )
  assert.match(questions['paper-1-40'].explanation, /45,700＋6,430＋12,300＝64,430/)
  assert.equal(
    +questions['drill-28'].answer,
    314000 - 45800 - tax(302000 - 45800, 0) - 10700 + 3200,
  )
})
test('勤怠の確定前は訂正資料を見せず、ケース4件の所得税・振込額を相互照合する', () => {
  assert.ok(!JSON.stringify(questions['correction-0'].documents).includes('訂正承認後'))
  assert.ok(JSON.stringify(questions['correction-1'].documents).includes('訂正承認後'))
  const amounts = [
    ['regular', 4, 300000, 6000, 41232, 0, 11800],
    ['change', 3, 304000, 10000, 41252, 1, 11800],
    ['correction', 6, 310000, 8000, 44120, 0, 12600],
  ].map(([key, i, gross, commute, ins, n, local]) => {
    const income = tax(gross - commute - ins, n)
    assert.equal(+questions[key + '-' + i].answer, income)
    const net = gross - ins - income - local
    assert.equal(+questions[key + '-' + (i + 1)].answer, net)
    return net
  })
  assert.equal(+questions['closing-0'].answer, amounts[1] + amounts[2])
})
test('総合実技の途中再開・訂正・一括採点。復習だけでは完了にしない', () => {
  const key = 'final-check',
    m = labs.find((l) => l.id === key)
  const salaryTax = tax(297000 - 44110, 1),
    bonusTax = Math.floor(((400000 - 58760) * 6126) / 100000)
  const salary = 308000 - 44110 - salaryTax - 13100,
    bonus = 400000 - 58760 - bonusTax
  assert.deepEqual(
    m.ids.filter((id) => !questions[id].options).map((id) => +questions[id].answer),
    [252890, salaryTax, salary, bonusTax, bonus, salary + bonus, salaryTax + bonusTax],
  )
  let s = empty()
  start(s, key)
  moveFinal(s, 1)
  assert.equal(s.runs[key].index, 0)
  assert.equal(submitFinal(s), undefined)
  for (const [i, id] of m.ids.entries()) {
    s.runs[key].input = i === 0 ? '0' : questions[id].answer
    check(s, key)
    assert.deepEqual(s.answers, {})
    if (i === 1) {
      moveFinal(s, 0)
      assert.equal(s.runs[key].input, '0')
      moveFinal(s, 1)
      assert.equal(s.runs[key].input, '4590')
    }
    moveFinal(s, i + 1)
    s = JSON.parse(JSON.stringify(s))
    assert.ok(validProgress(s))
  }
  assert.equal(submitFinal(s).correct, 9)
  assert.equal(submitFinal(s), undefined)
  assert.ok(!passed(s, m))
  assert.deepEqual(mistakes(s), [m.ids[0]])
  assert.ok(validProgress(s))
  start(s, 'review')
  s.runs.review.input = '252890'
  check(s, 'review')
  advance(s, 'review')
  assert.ok(!passed(s, m))
  assert.equal(s.finalAnswers[m.ids[0]], '0')
  assert.ok(!validProgress({ ...s, version: 1 }))
})
test('実務の全章と数値ドリルの採点キーを照合', () => {
  assert.equal(
    questions['chapter-12-1'].answer,
    String(308000 - 44500 - tax(298400 - 44500, 1) - 11000),
  )
  assert.deepEqual(
    lessons.map((m) => Number(questions[m.ids.at(-1)].answer)),
    [
      261800 - 46200 - 215600,
      2 + 1,
      229000 + 16000,
      252000 - 248000,
      1,
      565 - 45 - 20,
      32 + 6 + 5 - 40,
      (78 + 84) / 2 - 80,
      5 - 1 - 1,
      22 - 10 + 1,
      288000 / 160,
      (1520 * 295) / 100,
      (252000 / 150 / 60) * 25,
      (20 * 3) / 4,
      3,
      9 - 3,
      9,
      262000 + 12000 + 18000,
      (282000 + 310000) / 2,
      2,
      (320000 * 1008) / 20000,
      (282000 * 5) / 1000,
      756000 - 720000 + 780000,
      12000 - 9600,
      1,
      tax(306000 - 8000 - 44000, 0),
      14200 + 12700,
      314000 - 45800 - tax(302000 - 45800, 0) - 10700 + 3200,
      (578000 * 183) / 2000,
      314000 - Math.floor((314000 * 4084) / 100000),
    ],
  )
})

test('誤答と未回答を配点順に集計して通常練習へ戻す', () => {
  const mistakes = [9, 38, 40].map((n) => exams[0].questions[n - 1])
  const priorities = reviewLessons(mistakes)
  assert.deepEqual(priorities, [
    ['step-26', 6],
    ['step-28', 6],
    ['step-11', 2],
  ])
  const state = empty()
  start(state, priorities[0][0])
  assert.ok(state.runs['step-26'].ids.includes('drill-26'))
})
