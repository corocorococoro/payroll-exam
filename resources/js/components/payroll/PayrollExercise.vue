<script setup lang="ts">
import { Link } from '@inertiajs/vue3';
import { ExternalLink } from '@lucide/vue';
import { computed, nextTick, ref } from 'vue';
import PayrollDocuments from '@/components/PayrollDocuments.vue';
import { usePayrollExercise } from '@/composables/usePayrollExercise';
import PayrollQuestion from './PayrollQuestion.vue';
import { base } from './types';
import type { ActiveExercise, ExerciseSummary } from './types';

const props = defineProps<{
    active: ActiveExercise;
    exercises: ExerciseSummary[];
    userId: number;
}>();
const {
    answers,
    restored,
    storageFailed,
    firstBlank,
    filled,
    busy,
    grade,
    error,
    invalidIndex,
    outdated,
    submit: gradeAnswers,
    retry: resetAnswers,
} = usePayrollExercise(props.userId, props.active);
const track = computed(() =>
    props.exercises.filter((item) => item.track === props.active.track),
);
const position = computed(
    () => track.value.findIndex((item) => item.id === props.active.id) + 1,
);
const passedThisVisit = ref(false);
const passed = computed(
    () =>
        track.value.filter(
            (item) =>
                item.passed ||
                (item.id === props.active.id && passedThisVisit.value),
        ).length,
);
const next = computed(() => {
    const remaining = track.value.filter(
        (item) => !item.passed && item.id !== props.active.id,
    );

    return (
        track.value.slice(position.value).find((item) => !item.passed) ??
        remaining[0] ??
        (props.active.track === 'path'
            ? props.exercises.find(
                  (item) => item.track === 'practice' && !item.passed,
              )
            : undefined)
    );
});
const reader = ref<HTMLDialogElement>();
const summary = ref<HTMLElement>();
async function jump(i: number) {
    await nextTick();
    const field = document.getElementById('answer-' + i);
    field?.scrollIntoView({ block: grade.value ? 'end' : 'center' });
    const target =
        field?.querySelector<HTMLInputElement>(
            'input:checked:enabled, input:not([type=radio]):enabled',
        ) ??
        field?.querySelector<HTMLInputElement>('input:enabled') ??
        field;
    target?.focus({ preventScroll: true });
}
async function submit() {
    await gradeAnswers();

    if (invalidIndex.value !== -1) {
        await jump(invalidIndex.value);
    } else if (grade.value) {
        passedThisVisit.value ||= grade.value.passed;
        await nextTick();
        summary.value?.focus({ preventScroll: true });
        summary.value?.scrollIntoView({ block: 'center' });
    }
}
function retry() {
    resetAnswers();
    void jump(Math.max(0, firstBlank.value));
}
</script>
<template>
    <p class="mb-2 text-sm text-slate-600 dark:text-slate-300">
        {{ active.track === 'practice' ? '月次締め ・ ケース' : '基本 ・ 第'
        }}{{ position }}{{ active.track === 'path' ? '章' : '' }} /
        {{ track.length }}　{{ passed }}件完了
    </p>
    <h1 class="text-2xl font-bold">{{ active.title }}</h1>
    <p class="mt-3 mb-4 text-sm leading-7 whitespace-pre-line">
        {{ active.intro }}
    </p>
    <p
        v-if="!grade"
        role="status"
        class="mb-4 text-sm text-teal-800 dark:text-teal-200"
    >
        {{
            storageFailed
                ? 'このブラウザでは入力途中の保存ができません。'
                : restored
                  ? 'このタブで入力していた解答を復元しました。'
                  : '途中の入力はこのタブ内に保存されます。'
        }}
    </p>
    <button
        v-if="restored && !grade"
        class="mb-4 rounded-xl bg-teal-800 px-4 py-3 text-sm font-bold text-white"
        @click="jump(firstBlank === -1 ? 0 : firstBlank)"
    >
        {{
            firstBlank === -1
                ? '入力内容を確認する'
                : '未回答の問' + (firstBlank + 1) + 'へ'
        }}
    </button>
    <button
        v-else-if="!grade && active.documents && active.documents.length > 1"
        type="button"
        class="mb-4 rounded-xl border border-teal-600 px-4 py-3 text-sm font-bold text-teal-800 lg:hidden dark:text-teal-200"
        @click="jump(0)"
    >
        解答欄へ進む ↓
    </button>
    <details
        v-if="active.modules.length"
        class="mb-5 rounded-xl border border-blue-200 p-4 text-sm dark:border-blue-900"
    >
        <summary
            class="cursor-pointer font-bold text-blue-700 dark:text-blue-300"
        >
            関連レッスンで学ぶ（{{ active.modules.length }}単元）
        </summary>
        <Link
            v-for="mod in active.modules"
            :key="mod.href"
            :href="mod.href"
            class="mt-3 flex items-center justify-between gap-2"
            >{{ mod.passed ? '✓ ' : '' }}{{ mod.name
            }}<ExternalLink class="size-4"
        /></Link>
    </details>
    <div
        class="grid items-start gap-5"
        :class="{ 'lg:grid-cols-2': active.documents?.length }"
    >
        <aside
            v-if="active.documents?.length"
            class="min-w-0 space-y-4 lg:sticky lg:top-32 lg:max-h-[calc(100dvh-9rem)] lg:overflow-auto"
        >
            <PayrollDocuments :sheets="active.documents" />
        </aside>
        <form novalidate class="min-w-0 space-y-4" @submit.prevent="submit">
            <template v-if="active.documents?.length">
                <div
                    class="sticky top-16 z-10 flex min-h-12 flex-wrap items-center justify-between gap-1 bg-[#f7f8fb] py-2 md:top-[120px] lg:static dark:bg-gray-950"
                >
                    <span class="text-sm font-bold tabular-nums"
                        >{{ filled }} / {{ active.tasks.length }} 問入力</span
                    >
                    <button
                        v-if="firstBlank !== -1 && !grade"
                        type="button"
                        class="px-1 py-2 text-sm font-semibold text-blue-700 dark:text-blue-300"
                        @click="jump(firstBlank)"
                    >
                        未回答へ ↓
                    </button>
                    <button
                        type="button"
                        class="rounded-full border border-teal-700 bg-white px-4 py-2 text-sm font-bold text-teal-800 shadow-sm lg:hidden dark:bg-teal-950 dark:text-teal-100"
                        @click="reader?.showModal()"
                    >
                        資料を見返す
                    </button>
                </div>
                <dialog
                    ref="reader"
                    aria-label="演習資料"
                    class="m-auto max-h-[80dvh] w-[94%] max-w-lg space-y-3 rounded-xl bg-slate-50 px-2 pb-4 text-slate-800 backdrop:bg-slate-900/50 dark:bg-slate-950 dark:text-slate-100"
                >
                    <div
                        class="sticky top-0 flex items-center justify-between bg-slate-50 p-3 font-bold dark:bg-slate-950"
                    >
                        演習資料<button
                            type="button"
                            class="rounded-lg bg-teal-700 px-4 py-2 text-sm text-white"
                            @click="reader?.close()"
                        >
                            解答に戻る
                        </button>
                    </div>
                    <PayrollDocuments :sheets="active.documents" />
                </dialog>
            </template>
            <div
                v-if="grade"
                ref="summary"
                tabindex="-1"
                role="status"
                class="scroll-mt-44 rounded-xl bg-blue-50 p-4 font-semibold text-blue-900 dark:bg-blue-950 dark:text-blue-100"
            >
                {{ grade.results.filter((row) => row.correct).length }}
                / {{ active.tasks.length }} 正解 ・
                {{
                    grade.passed
                        ? '全問正解です！'
                        : '解説を確認して、もう一度挑戦しましょう。'
                }}
                <div v-if="!grade.passed" class="mt-2 flex flex-wrap gap-2">
                    <template
                        v-for="(row, index) in grade.results"
                        :key="index"
                    >
                        <button
                            v-if="!row.correct"
                            type="button"
                            class="rounded-lg border border-blue-300 px-3 py-2 text-sm"
                            @click="jump(index)"
                        >
                            問{{ index + 1 }}の解説を読む
                        </button>
                    </template>
                </div>
                <p
                    v-if="
                        grade.passed &&
                        active.track === 'practice' &&
                        passed === track.length
                    "
                    class="mt-2"
                >
                    月次締めの全ケースを完了しました。
                </p>
                <button
                    v-if="!grade.passed"
                    type="button"
                    class="mt-3 block rounded-lg bg-blue-700 px-4 py-3 text-sm text-white"
                    @click="retry"
                >
                    間違えた問題だけ解き直す
                </button>
            </div>
            <PayrollQuestion
                v-for="(task, i) in active.tasks"
                :key="i"
                :task="task"
                :i="i"
                v-model="answers[i]"
                :result="grade?.results[i]"
                :error="invalidIndex === i ? error : undefined"
                :disabled="!!grade || busy"
            />
            <p
                v-if="error && invalidIndex === -1"
                role="alert"
                class="text-sm text-red-600"
            >
                {{ error }}
            </p>
            <button
                v-if="!grade && !outdated"
                :disabled="busy"
                class="w-full rounded-xl bg-blue-700 p-3 font-bold text-white disabled:opacity-60"
            >
                {{ busy ? '採点中…' : 'まとめて採点する' }}
            </button>
            <a
                v-else-if="outdated"
                :href="base + '/' + active.id"
                class="block rounded-xl bg-blue-700 p-3 text-center font-bold text-white"
                >最新版を読み込む</a
            >
            <template v-else-if="grade">
                <button
                    type="button"
                    class="w-full rounded-xl border border-blue-400 p-3 font-bold"
                    @click="retry"
                >
                    {{
                        grade.passed
                            ? '全問をもう一度解く'
                            : '間違えた問題だけ解き直す'
                    }}
                </button>
                <Link
                    :href="grade.passed && next ? base + '/' + next.id : base"
                    class="block rounded-xl bg-blue-700 p-3 text-center font-bold text-white"
                    >{{
                        grade.passed && next
                            ? '次へ ・ ' + next.title
                            : '一覧で進捗を確認'
                    }}</Link
                >
            </template>
        </form>
    </div>
</template>
