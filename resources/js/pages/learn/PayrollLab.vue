<script setup lang="ts">
import { Head, Link, usePage } from '@inertiajs/vue3';
import {
    ArrowRight,
    CheckCircle2,
    ChevronLeft,
    ExternalLink,
} from '@lucide/vue';
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import Kyuchan from '@/components/Kyuchan.vue';
import PayrollDocuments from '@/components/PayrollDocuments.vue';
import { postJson } from '@/lib/api';
import { normalizeAnswer } from '@/lib/normalizeAnswer';

type Exercise = {
    revision: string;
    id: string;
    title: string;
    track: 'path' | 'practice';
};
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
const userId = usePage().props.auth.user.id;
const key = (item: Exercise) =>
    'payroll:' + userId + ':' + item.id + ':' + item.revision;
const draftIds = ref<string[]>([]);
const restored = ref(false);
const storageFailed = ref(false);
const resume = computed(
    () =>
        props.exercises.find((item) => draftIds.value.includes(item.id)) ??
        props.exercises.find((item) => !item.passed),
);
const firstBlank = computed(() =>
    answers.value.findIndex((value) => !value.trim()),
);
const filled = computed(
    () => answers.value.filter((value) => value.trim()).length,
);
const invalidIndex = ref(-1);
const jump = async (i: number) => {
    await nextTick();
    const field = document.getElementById('answer-' + i);
    field?.scrollIntoView({ block: 'center' });
    field
        ?.querySelector<HTMLInputElement>('input')
        ?.focus({ preventScroll: true });
};
onMounted(() => {
    for (const item of props.exercises) {
        try {
            const raw = sessionStorage.getItem(key(item));

            if (!raw) {
                continue;
            }

            const draft: unknown = JSON.parse(raw);

            if (
                !Array.isArray(draft) ||
                draft.length !== item.count ||
                draft.some((v) => typeof v !== 'string') ||
                !draft.some((v) => v.trim())
            ) {
                continue;
            }

            draftIds.value.push(item.id);

            if (props.active?.id === item.id) {
                answers.value = draft;
                restored.value = true;
            }
        } catch {
            storageFailed.value = true;
        }
    }
});
function saveDraft() {
    const item = props.active;

    if (!item) {
        return;
    }

    try {
        if (grade.value?.passed || !answers.value.some((v) => v.trim())) {
            sessionStorage.removeItem(key(item));
        } else {
            sessionStorage.setItem(key(item), JSON.stringify(answers.value));
        }
    } catch {
        storageFailed.value = true;
    }
}
watch(
    answers,
    () => {
        error.value = '';
        invalidIndex.value = -1;
        saveDraft();
    },
    { deep: true },
);
const busy = ref(false);
const grade = ref<Grade | null>(null);
const error = ref('');
const reader = ref<HTMLDialogElement>();
const summary = ref<HTMLElement>();
async function submit() {
    const item = props.active;

    if (!item || busy.value || grade.value) {
        return;
    }

    error.value = '';
    const values = item.tasks.map((task, i) =>
        task.options ? answers.value[i] : normalizeAnswer(answers.value[i]),
    );
    const invalid = item.tasks.findIndex(
        (task, i) =>
            !values[i] || (!task.options && !/^\d{1,12}$/.test(values[i])),
    );

    if (invalid !== -1) {
        invalidIndex.value = invalid;
        error.value = answers.value[invalid].trim()
            ? '12桁以内の整数で入力してください。例 12,500'
            : 'この問題に解答してください。';
        await jump(invalid);

        return;
    }

    busy.value = true;

    try {
        grade.value = await postJson<Grade>(base + '/' + item.id, {
            revision: item.revision,
            answers: values,
        });
        saveDraft();
        await nextTick();
        summary.value?.focus();
        summary.value?.scrollIntoView({ block: 'center' });
    } catch (e) {
        error.value =
            e instanceof Error && e.message.includes('教材が更新')
                ? e.message
                : '採点できませんでした。入力は残っています。通信を確認してもう一度採点してください。';
    } finally {
        busy.value = false;
    }
}
function retry() {
    const previous = grade.value;

    if (!previous) {
        return;
    }

    const focusIndex = previous.results.findIndex((row) => !row.correct);
    answers.value = answers.value.map((v, i) =>
        previous.passed || !previous.results[i].correct ? '' : v,
    );
    grade.value = null;
    restored.value = false;
    void jump(Math.max(0, focusIndex));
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
            <div
                class="my-4 flex items-center justify-between gap-3 rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50 to-white p-5 dark:border-teal-900 dark:from-teal-950 dark:to-gray-900"
            >
                <div v-if="resume">
                    <p
                        class="text-sm font-bold text-teal-800 dark:text-teal-200"
                    >
                        {{
                            draftIds.includes(resume.id)
                                ? '入力の続きから'
                                : '次の練習'
                        }}
                        ・ {{ resume.count }}問
                    </p>
                    <h2 class="my-2 text-lg font-bold">{{ resume.title }}</h2>
                    <Link
                        :href="base + '/' + resume.id"
                        class="inline-flex min-h-11 items-center gap-2 rounded-xl bg-teal-800 px-5 font-bold text-white"
                        >{{
                            draftIds.includes(resume.id)
                                ? '再開する'
                                : '練習を始める'
                        }}<ArrowRight class="size-4"
                    /></Link>
                </div>
                <div v-else>
                    <h2 class="text-lg font-bold">
                        全16章と月次締めを完了しました
                    </h2>
                    <p class="mt-1 text-sm">
                        次は模試で、初めて見る問題を解いてみましょう。
                    </p>
                </div>
                <Kyuchan mood="point" :size="87" />
            </div>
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
            <p class="mb-4 text-sm text-slate-600 dark:text-slate-300">
                全問正解で完了。ここでの練習は模試の判定やXPに影響しません。
            </p>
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
                                    draftIds.includes(item.id)
                                        ? ' ・ 入力途中'
                                        : item.passed
                                          ? ' ・ 再挑戦'
                                          : ''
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
            <p class="mt-3 mb-4 text-sm leading-7 whitespace-pre-line">
                {{ active.intro }}
            </p>
            <p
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
                v-if="restored"
                class="mb-4 rounded-xl bg-teal-800 px-4 py-3 text-sm font-bold text-white"
                @click="jump(firstBlank === -1 ? 0 : firstBlank)"
            >
                {{
                    firstBlank === -1
                        ? '入力内容を確認する'
                        : '未回答の問' + (firstBlank + 1) + 'へ'
                }}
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
                <form
                    novalidate
                    class="min-w-0 space-y-4"
                    @submit.prevent="submit"
                >
                    <template v-if="active.documents?.length">
                        <div
                            class="sticky top-16 z-10 flex min-h-12 items-center justify-between gap-1 bg-[#f7f8fb] py-2 md:top-[120px] lg:static dark:bg-gray-950"
                        >
                            <span class="text-sm font-bold tabular-nums"
                                >{{ filled }} /
                                {{ active.tasks.length }} 問入力</span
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
                        <button
                            v-if="!grade.passed"
                            type="button"
                            class="mt-3 block rounded-lg bg-blue-700 px-4 py-3 text-sm text-white"
                            @click="retry"
                        >
                            間違えた問題だけ解き直す
                        </button>
                    </div>
                    <section
                        :id="'answer-' + i"
                        :class="{ 'ring-2 ring-rose-500': invalidIndex === i }"
                        v-for="(task, i) in active.tasks"
                        :key="i"
                        class="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900"
                    >
                        <p
                            v-if="invalidIndex === i"
                            role="alert"
                            class="mb-2 font-semibold text-rose-700 dark:text-rose-300"
                        >
                            {{ error }}
                        </p>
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
                    <p
                        v-if="error && invalidIndex === -1"
                        role="alert"
                        class="text-sm text-red-600"
                    >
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
                            {{
                                grade.passed
                                    ? '全問をもう一度解く'
                                    : '間違えた問題だけ解き直す'
                            }}
                        </button>
                        <Link
                            :href="
                                grade.passed && next
                                    ? base + '/' + next.id
                                    : base
                            "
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
    </div>
</template>
