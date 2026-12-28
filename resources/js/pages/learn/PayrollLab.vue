<script setup lang="ts">
import { Head, Link } from '@inertiajs/vue3';
import {
    ArrowRight,
    CheckCircle2,
    ChevronLeft,
    ExternalLink,
} from '@lucide/vue';
import { computed, nextTick, ref } from 'vue';
import KyuchanMoment from '@/components/KyuchanMoment.vue';
import PayrollDocuments from '@/components/PayrollDocuments.vue';
import { postJson } from '@/lib/api';

type Exercise = { id: string; title: string; track: 'path' | 'practice' };
type Sheet = { title: string; headers: string[]; rows: string[][] };
type Task = { prompt: string; options?: string[]; unit?: string };
type Grade = {
    passed: boolean;
    results: { correct: boolean; answer: string; explanation: string }[];
};
const props = defineProps<{
    exercises: (Exercise & { passed: boolean; count: number })[];
    active:
        | (Exercise & {
              revision: string;
              intro: string;
              documents?: Sheet[];
              tasks: Task[];
              modules: { name: string; href: string; passed: boolean }[];
          })
        | null;
}>();
const base = '/learn/payroll';
const groups = [
    {
        track: 'path',
        title: '給与計算の基本',
        description:
            '16章で仕事の流れをつかみます。各章の関連レッスンで苦手なところを復習できます。',
    },
    {
        track: 'practice',
        title: '株式会社きゅーよの月次締め',
        description:
            '前月の答えを翌月の資料で使う練習です。上から順に進め、ケースごとに全問正解を目指しましょう。',
    },
].map((group) => ({
    ...group,
    items: props.exercises.filter((item) => item.track === group.track),
}));
const next = computed(
    () =>
        props.exercises[
            props.exercises.findIndex((item) => item.id === props.active?.id) +
                1
        ],
);
const answers = ref<string[]>(props.active?.tasks.map(() => '') ?? []);
const busy = ref(false);
const grade = ref<Grade | null>(null);
const error = ref('');
const reader = ref<HTMLDialogElement>();
const summary = ref<HTMLElement>();
function normalize(value: string) {
    const text = value.normalize('NFKC').trim();

    return /^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(text)
        ? text.replaceAll(',', '')
        : '';
}
async function submit() {
    const item = props.active;

    if (!item || busy.value || grade.value) {
        return;
    }

    error.value = '';
    const values = item.tasks.map((task, i) =>
        task.options ? answers.value[i] : normalize(answers.value[i]),
    );
    const invalid = item.tasks.findIndex(
        (task, i) => !values[i] || (!task.options && values[i].length > 12),
    );

    if (invalid !== -1) {
        error.value =
            '問' +
            (invalid + 1) +
            'の解答を確認してください。金額や人数は12桁以内の整数で入力します。';

        return;
    }

    busy.value = true;

    try {
        grade.value = await postJson<Grade>(base + '/' + item.id, {
            revision: item.revision,
            answers: values,
        });
        await nextTick();
        summary.value?.focus();
    } catch (e) {
        error.value =
            e instanceof Error
                ? e.message
                : '採点できませんでした。もう一度お試しください。';
    } finally {
        busy.value = false;
    }
}
function retry() {
    grade.value = null;
    answers.value.fill('');
    window.scrollTo(0, 0);
}
</script>

<template>
    <Head :title="active?.title ?? '給与実務トレーニング'" />
    <div class="mx-auto max-w-4xl text-slate-800 dark:text-slate-100">
        <Link
            :href="active ? base : '/learn'"
            class="mb-5 inline-flex items-center gap-1 text-sm font-semibold text-blue-700 dark:text-blue-300"
            ><ChevronLeft class="size-4" />{{
                active ? 'トレーニング一覧' : '学習に戻る'
            }}</Link
        >
        <p
            class="mb-1 text-xs font-bold tracking-wide text-teal-700 dark:text-teal-300"
        >
            {{
                active?.track === 'practice'
                    ? '実務演習'
                    : '給与実務トレーニング'
            }}
            ・ 試作版
        </p>
        <template v-if="!active">
            <h1 class="text-2xl font-bold tracking-tight">
                給与計算から月次締めまで
            </h1>
            <KyuchanMoment
                class="my-4"
                mood="point"
                :size="84"
                message="計算の根拠をたどってみよう。ここでの結果は2級の模試判定やXPには影響しないよ。"
            />
            <nav
                class="my-5 flex items-center gap-2 text-sm font-semibold text-teal-800 dark:text-teal-200"
            >
                <a
                    href="#practice"
                    class="rounded-full bg-teal-50 px-4 py-2 dark:bg-teal-950"
                    >月次締めの演習へ ↓</a
                >
                <Link
                    href="/mock-exams"
                    class="rounded-full bg-blue-50 px-4 py-2 text-blue-800 dark:bg-blue-950 dark:text-blue-200"
                    >2級模試へ →</Link
                >
            </nav>
            <section
                :id="group.track"
                v-for="(group, g) in groups"
                :key="group.track"
                class="mb-8 scroll-mt-36"
            >
                <div class="mb-2 flex items-center justify-between gap-3">
                    <h2 class="text-lg font-bold">{{ group.title }}</h2>
                    <span
                        class="shrink-0 text-sm font-bold text-teal-700 tabular-nums dark:text-teal-300"
                        >{{
                            group.items.filter((item) => item.passed).length
                        }}
                        / {{ group.items.length }} 完了</span
                    >
                </div>
                <p
                    class="mb-4 text-sm leading-6 text-slate-600 dark:text-slate-300"
                >
                    {{ group.description }}
                </p>
                <div class="grid gap-2 sm:grid-cols-2">
                    <Link
                        v-for="(item, i) in group.items"
                        :key="item.id"
                        :href="base + '/' + item.id"
                        class="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-900"
                    >
                        <CheckCircle2
                            v-if="item.passed"
                            class="size-7 shrink-0 text-emerald-600"
                            aria-label="完了"
                        />
                        <span
                            v-else
                            class="grid size-8 shrink-0 place-content-center rounded-lg text-sm font-bold"
                            :class="
                                g
                                    ? 'bg-teal-50 text-teal-800'
                                    : 'bg-blue-50 text-blue-800'
                            "
                            >{{ String(i + 1).padStart(2, '0') }}</span
                        >
                        <span class="flex-1 text-sm font-bold"
                            >{{ item.title
                            }}<span
                                class="mt-1 block text-xs font-normal text-slate-500 dark:text-slate-400"
                                >{{ item.count }}問{{
                                    item.passed ? ' ・ 再挑戦' : ''
                                }}</span
                            ></span
                        ><ArrowRight class="size-4 shrink-0" />
                    </Link>
                </div>
            </section>
            <Link
                href="/mock-exams"
                class="flex items-center justify-between rounded-xl bg-blue-700 p-4 font-bold text-white"
                >2級の模擬試験に挑戦する<ArrowRight class="size-5"
            /></Link>
        </template>
        <template v-else>
            <h1 class="text-2xl font-bold">{{ active.title }}</h1>
            <p class="my-4 text-sm leading-7 whitespace-pre-line">
                {{ active.intro }}
            </p>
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
                    class="min-w-0 space-y-4 lg:sticky lg:top-20 lg:max-h-[78vh] lg:overflow-auto"
                >
                    <PayrollDocuments :sheets="active.documents" />
                </aside>
                <form class="min-w-0 space-y-4" @submit.prevent="submit">
                    <template v-if="active.documents?.length">
                        <div
                            class="sticky top-[118px] z-10 flex justify-end md:top-16 lg:hidden"
                        >
                            <button
                                type="button"
                                class="rounded-full border border-teal-700 bg-white px-4 py-2 text-sm font-bold text-teal-800 shadow-sm dark:bg-teal-950 dark:text-teal-100"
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
                    </div>
                    <section
                        v-for="(task, i) in active.tasks"
                        :key="i"
                        class="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900"
                    >
                        <fieldset :disabled="!!grade || busy" class="min-w-0">
                            <legend
                                class="mb-3 text-sm leading-6 font-semibold"
                            >
                                <span
                                    class="mb-1 block text-xs font-bold text-blue-700 dark:text-blue-300"
                                    >問 {{ i + 1 }}</span
                                >{{ task.prompt }}
                            </legend>
                            <div v-if="task.options" class="space-y-2">
                                <label
                                    v-for="opt in task.options"
                                    :key="opt"
                                    class="flex cursor-pointer items-start gap-2 rounded-lg border p-3 text-sm leading-6"
                                    :class="
                                        answers[i] === opt
                                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-950'
                                            : 'border-slate-200 dark:border-slate-700'
                                    "
                                >
                                    <input
                                        v-model="answers[i]"
                                        type="radio"
                                        :name="'task' + i"
                                        :value="opt"
                                        class="mt-1.5 shrink-0"
                                        required
                                    />{{ opt }}</label
                                >
                            </div>
                            <label
                                v-else
                                class="flex items-center gap-2 text-sm"
                                ><input
                                    v-model="answers[i]"
                                    inputmode="numeric"
                                    required
                                    :aria-label="'問' + (i + 1) + 'の解答'"
                                    placeholder="数字で入力"
                                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-right text-base tabular-nums dark:border-slate-600"
                                />{{ task.unit }}</label
                            >
                        </fieldset>
                        <div
                            v-if="grade"
                            class="mt-4 border-t pt-3 text-sm leading-6"
                        >
                            <strong
                                :class="
                                    grade.results[i].correct
                                        ? 'text-emerald-700 dark:text-emerald-300'
                                        : 'text-orange-800 dark:text-orange-300'
                                "
                                >{{
                                    grade.results[i].correct ? '正解' : '要確認'
                                }}
                                ・ {{ grade.results[i].answer
                                }}{{ task.unit }}</strong
                            >
                            <p class="mt-1 whitespace-pre-line">
                                {{ grade.results[i].explanation }}
                            </p>
                        </div>
                    </section>
                    <p v-if="error" role="alert" class="text-sm text-red-600">
                        {{ error }}
                    </p>
                    <button
                        v-if="!grade"
                        :disabled="busy"
                        class="w-full rounded-xl bg-blue-700 p-3 font-bold text-white disabled:opacity-60"
                    >
                        {{ busy ? '採点中…' : 'まとめて採点する' }}
                    </button>
                    <template v-else>
                        <button
                            type="button"
                            class="w-full rounded-xl border border-blue-400 p-3 font-bold"
                            @click="retry"
                        >
                            もう一度解く
                        </button>
                        <Link
                            :href="next ? base + '/' + next.id : base"
                            class="block rounded-xl bg-blue-700 p-3 text-center font-bold text-white"
                            >{{
                                next
                                    ? '次へ ・ ' + next.title
                                    : '一覧で進捗を確認'
                            }}</Link
                        >
                    </template>
                </form>
            </div>
        </template>
    </div>
</template>
