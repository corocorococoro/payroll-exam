<script setup lang="ts">
import { computed } from 'vue'
import { FileText, CircleCheck, RotateCcw, ChevronDown } from '@lucide/vue'
import { displayAnswer, isRight, sheetsById, type Question } from './catalog'
import sources from './data/official-sources.json'
const props = defineProps<{
  q: Question
  modelValue: string
  revealed: boolean
  exam?: boolean
  summaryOnly?: boolean
}>()
defineEmits<{ 'update:modelValue': [value: string] }>()
const right = computed(() => isRight(props.q, props.modelValue))
const links = computed(() =>
  props.q.sources?.map((k) => sources[k as keyof typeof sources]).filter(Boolean),
)
const docs = computed(
  () => props.q.documents ?? props.q.refs?.flatMap((slug) => sheetsById[slug]?.tables ?? []) ?? [],
)
</script>
<template>
  <section class="stack question">
    <h2 v-if="!summaryOnly" class="prompt">{{ q.prompt }}</h2>
    <details v-if="docs.length" class="docs">
      <summary class="row">
        <FileText :size="19" />{{ q.documents ? '業務資料・前提条件' : '計算資料' }}
        <ChevronDown :size="18" />
      </summary>
      <p v-if="q.intro">{{ q.intro }}</p>
      <template v-for="slug in q.refs" :key="slug"
        ><p v-for="note in sheetsById[slug]?.notes" :key="note">{{ note }}</p></template
      >
      <div v-for="table in docs" :key="table.title">
        <h3>{{ table.title }}</h3>
        <div class="scroll" tabindex="0">
          <table>
            <thead>
              <tr>
                <th v-for="(h, i) in table.headers" :key="i">{{ h }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, j) in table.rows" :key="j">
                <td v-for="(c, k) in row" :key="k">{{ c }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </details>
    <div v-if="q.options" class="choices">
      <button
        v-for="opt in q.options"
        :key="opt.key"
        type="button"
        :disabled="revealed"
        :aria-pressed="opt.key === modelValue"
        :class="{
          selected: opt.key === modelValue,
          correct: revealed && opt.key === q.answer,
          wrong: revealed && opt.key === modelValue && !right,
        }"
        @click="$emit('update:modelValue', opt.key)"
      >
        <b>{{ opt.key }}</b
        ><span>{{ opt.text }}</span
        ><CircleCheck v-if="revealed && opt.key === q.answer" :size="20" />
      </button>
    </div>
    <label v-else class="row"
      >解答
      <input
        aria-label="数値で解答"
        inputmode="numeric"
        autocomplete="off"
        :disabled="revealed"
        :value="modelValue"
        maxlength="16"
        placeholder="数字を入力"
        @input="$emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      />
      {{ q.unit }}
    </label>
    <div v-if="revealed" class="explain" :class="{ again: !right }" role="status">
      <h3 class="row">
        <CircleCheck v-if="right" /><RotateCcw v-else />{{
          right ? '正解！' : modelValue ? 'もう一度確認しよう' : '未回答'
        }}
      </h3>
      <strong v-if="!right">正解　{{ displayAnswer(q, q.answer) }}</strong>
      <p v-if="q.feedback?.[modelValue]">{{ q.feedback[modelValue] }}</p>
      <p>{{ q.explanation }}</p>
      <details v-if="links?.length">
        <summary>出典・参考資料</summary>
        <a
          v-for="src in links"
          :key="src.url"
          :href="src.url"
          target="_blank"
          rel="noopener noreferrer"
          >{{ src.label }} ↗</a
        >
      </details>
    </div>
  </section>
</template>
<style scoped>
.prompt {
  font-size: clamp(17px, 2vw, 20px);
  line-height: 1.8;
  white-space: pre-line;
}
.choices {
  display: grid;
  gap: 10px;
}
.choices button {
  display: flex;
  align-items: center;
  text-align: left;
  padding: 13px 16px;
  gap: 13px;
  border: 1.5px solid var(--line);
  border-radius: 15px;
  line-height: 1.65;
  font-weight: 550;
}
.choices b {
  display: grid;
  place-items: center;
  flex: none;
  width: 32px;
  height: 32px;
  background: #f1f5fb;
  color: #55708f;
  border-radius: 10px;
}
.choices button.selected,
.choices button:hover:enabled {
  border-color: var(--blue);
  color: var(--blue);
  background: #f1f7ff;
}
.selected b {
  background: var(--blue);
  color: white;
}
.choices button.correct {
  background: #eefbf7;
  border-color: var(--green);
  color: #057358;
}
.correct b {
  background: var(--green);
  color: white;
}
.choices button.wrong {
  border-color: #df914e;
  color: #a3541c;
  background: #fff6eb;
}
.wrong b {
  background: #b85822;
}
.explain {
  background: #effaf5;
  padding: 20px;
  border-radius: 14px;
  line-height: 1.85;
}
.explain h3 {
  color: var(--green);
}
.again {
  background: #fff7ec;
}
.again h3 {
  color: #ac5817;
}
.explain p,
.explain strong,
.explain details {
  display: block;
  margin-top: 10px;
}
.explain a {
  display: block;
  font-size: 14px;
}
.docs[open] {
  max-height: 46dvh;
  overflow: auto;
  overscroll-behavior: contain;
  padding-top: 0;
}
.docs[open] summary {
  position: sticky;
  top: 0;
  background: #f5f8fe;
  z-index: 1;
  padding: 12px 0;
}
.docs {
  background: #f5f8fe;
  padding: 14px;
  border-radius: 14px;
  font-size: 14px;
  min-width: 0;
}
.docs summary {
  color: var(--blue);
  font-weight: bold;
}
.docs[open] summary svg:last-of-type {
  transform: rotate(180deg);
}
.docs :is(h3, p) {
  margin: 12px 0 6px;
  font-size: 14px;
  line-height: 1.7;
}
.scroll {
  overflow: auto;
}
table {
  border-spacing: 0;
  width: 100%;
  background: white;
  font-variant-numeric: tabular-nums;
}
td,
th {
  border-bottom: 1px solid var(--line);
  padding: 8px;
  min-width: 7em;
  text-align: left;
}
th {
  position: sticky;
  top: 0;
  background: #e5edfa;
}
input {
  padding: 12px;
  flex: 1;
  border: 1px solid #96adc7;
  border-radius: 12px;
  min-width: 0;
}
</style>
