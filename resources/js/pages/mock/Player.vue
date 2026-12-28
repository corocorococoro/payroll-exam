<script setup lang="ts">
import { Head, router } from '@inertiajs/vue3';
import {
    BookOpen,
    Calculator,
    ChevronLeft,
    ChevronRight,
    Clock3,
    Save,
    X,
} from '@lucide/vue';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import MockCalculator from '@/components/mock/MockCalculator.vue';
import MockNavigation from '@/components/mock/MockNavigation.vue';
import ReferenceSheetsModal from '@/components/ReferenceSheetsModal.vue';
import { useMockAnswers } from '@/composables/useMockAnswers';
import { useMockClock } from '@/composables/useMockClock';
import type { Choice, ReferenceSheetData } from '@/types';

type ExamQuestion = {
    id: number;
    position: number;
    points: number;
    type: 'choice' | 'numeric';
    question_text: string;
    choices: Choice[] | null;
    is_calculation: boolean;
    reference_sheet_slugs: string[];
    unit_name: string;
};
const props = defineProps<{
    attempt: {
        id: number;
        name: string;
        time_limit_minutes: number;
        remaining_seconds: number;
        answers: Record<string, string>;
    };
    questions: ExamQuestion[];
    reference_sheets: ReferenceSheetData[];
    reference_sheets_unavailable: boolean;
}>();

const sheetsOpen = ref(false);
const submission = ref<HTMLDialogElement>();
const calculatorOpen = ref(false);
const finishing = ref(false);
const leaving = ref(false);
const leaveError = ref(false);
const submissionUnconfirmed = ref(false);
let disposed = false;
onBeforeUnmount(() => {
    disposed = true;
});
const attemptUrl = `/mock-attempts/${props.attempt.id}`;
const { remaining, formattedTime, refresh } = useMockClock(
    props.attempt.remaining_seconds,
);
const expired = computed(() => remaining.value === 0);
const locked = computed(
    () => leaving.value || finishing.value || expired.value,
);
const { answers, update, save, dirty, saveError, saveLabel, stopSaving } =
    useMockAnswers(
        props.attempt.id,
        props.attempt.answers,
        () => refresh() > 0,
        () => {
            remaining.value = 0;
        },
    );
const firstBlank = computed(() =>
    props.questions.findIndex((q) => !answers[q.id]?.trim()),
);
const index = ref(Math.max(0, firstBlank.value));
const current = computed(() => props.questions[index.value]);
const answeredCount = computed(
    () => props.questions.filter((q) => answers[q.id]?.trim()).length,
);

function go(position: number) {
    if (locked.value) {
        return;
    }

    index.value = Math.max(0, Math.min(props.questions.length - 1, position));
    submission.value?.close();
    window.scrollTo(0, 0);
}

function confirmSubmission() {
    if (!locked.value && !submission.value?.open) {
        submission.value?.showModal();
    }
}

async function leave() {
    if (locked.value) {
        return;
    }

    leaving.value = true;
    leaveError.value = false;

    if (!(await save()) || disposed || !refresh()) {
        leaving.value = false;

        return;
    }

    function failed() {
        leaveError.value = true;

        return false;
    }
    router.visit('/mock-exams', {
        replace: true,
        onNetworkError: failed,
        onHttpException: failed,
        onFinish: () => {
            leaving.value = false;
        },
    });
}

async function finish() {
    if (
        finishing.value ||
        submissionUnconfirmed.value ||
        !submission.value?.open
    ) {
        return;
    }

    finishing.value = true;
    leaveError.value = false;
    // 期限直前の保存を待つ。期限後の採点対象はサーバーで保存済みの解答だけ。
    const saved = await save();

    if (disposed || (!saved && refresh() > 0)) {
        finishing.value = false;

        return;
    }

    function failed() {
        submissionUnconfirmed.value = true;

        return false;
    }
    router.post(
        attemptUrl + '/finish',
        {},
        {
            replace: true,
            onError: failed,
            onHttpException: failed,
            onNetworkError: failed,
            onCancel: failed,
            onFinish: () => {
                finishing.value = false;
            },
        },
    );
}

function timeUp() {
    // A stalled PATCH must not prevent submission after the deadline.
    stopSaving();
    sheetsOpen.value = false;

    if (!submission.value?.open) {
        submission.value?.showModal();
    }

    void finish();
}
onMounted(() => {
    if (expired.value) {
        timeUp();
    }
});
watch(expired, (ended) => {
    if (ended) {
        timeUp();
    }
});
</script>

<template>
    <Head :title="attempt.name" />
    <div class="flex min-h-dvh flex-col bg-gray-50 dark:bg-gray-950">
        <header
            class="sticky top-0 z-20 border-b bg-white dark:border-gray-800 dark:bg-gray-900"
        >
            <div class="mx-auto flex h-14 max-w-5xl items-center gap-2 px-3">
                <button
                    aria-label="解答を保存して模試一覧へ"
                    :disabled="locked"
                    class="flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    @click="leave"
                >
                    <X class="size-5" />{{ leaving ? '保存中' : '中断' }}
                </button>
                <p
                    class="hidden flex-1 truncate text-sm font-semibold text-gray-700 sm:block dark:text-gray-100"
                >
                    {{ attempt.name }}
                </p>
                <span
                    class="ml-auto flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300"
                    ><Save class="size-3" />{{ saveLabel }}</span
                ><span
                    :class="[
                        'flex items-center gap-1 rounded-full px-3 py-1.5 font-mono text-sm font-bold',
                        remaining < 600
                            ? 'bg-rose-100 text-rose-600'
                            : 'bg-blue-100 text-[#285ac8]',
                    ]"
                    ><Clock3 class="size-4" />{{ formattedTime }}</span
                >
            </div>
        </header>
        <main
            class="mx-auto grid w-full max-w-5xl flex-1 gap-4 p-4 pb-24 md:grid-cols-[1fr_260px]"
        >
            <div>
                <p
                    v-if="Object.keys(attempt.answers).length"
                    class="mb-3 text-xs text-slate-600 dark:text-slate-300"
                >
                    保存済みの解答を読み込みました。中断中も残り時間は減ります。
                </p>
                <p
                    v-if="reference_sheets_unavailable"
                    class="mb-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900"
                    role="status"
                >
                    この受験では開始時の資料集が保存されていません。資料を必要とする問題を再現できないため、結果は初見の合格目安に含めません。
                </p>
                <div
                    class="mb-3 flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300"
                >
                    <span
                        >問 {{ current.position }} / {{ questions.length }}　{{
                            current.unit_name
                        }}</span
                    ><span>{{ current.points }}点</span>
                </div>
                <section
                    class="rounded-lg border border-blue-100 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
                >
                    <p
                        class="text-[15px] leading-relaxed font-medium whitespace-pre-wrap text-gray-700 dark:text-gray-200"
                    >
                        {{ current.question_text }}
                    </p>
                    <div class="mt-3 flex gap-2">
                        <button
                            v-if="
                                current.is_calculation ||
                                current.reference_sheet_slugs.length
                            "
                            class="flex items-center gap-1 rounded-full bg-sky-100 px-3 py-1.5 text-xs font-bold text-sky-600"
                            @click="sheetsOpen = true"
                        >
                            <BookOpen class="size-4" />資料集</button
                        ><button
                            class="flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-600"
                            @click="calculatorOpen = !calculatorOpen"
                        >
                            <Calculator class="size-4" />電卓
                        </button>
                    </div>
                </section>
                <MockCalculator v-show="calculatorOpen" />
                <div
                    v-if="current.type === 'choice' && current.choices"
                    class="mt-4 space-y-2"
                >
                    <button
                        v-for="choice in current.choices"
                        :key="choice.key"
                        :aria-pressed="
                            answers[String(current.id)] === choice.key
                        "
                        :disabled="locked"
                        :class="[
                            'flex w-full items-start gap-3 rounded-md border bg-white p-3.5 text-left text-sm transition dark:bg-gray-900',
                            answers[String(current.id)] === choice.key
                                ? 'border-[#2864f0] bg-blue-50 dark:bg-blue-950'
                                : 'border-gray-200 dark:border-gray-700',
                        ]"
                        @click="update(current.id, choice.key)"
                    >
                        <span
                            :class="[
                                'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                                answers[String(current.id)] === choice.key
                                    ? 'bg-[#2864f0] text-white'
                                    : 'bg-gray-100 text-gray-500 dark:bg-gray-800',
                            ]"
                            >{{ choice.key }}</span
                        ><span
                            class="pt-0.5 text-gray-700 dark:text-gray-200"
                            >{{ choice.text }}</span
                        >
                    </button>
                </div>
                <div
                    v-else
                    class="mt-4 rounded-md border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900"
                >
                    <label
                        for="exam-answer"
                        class="mb-2 block text-xs font-bold text-gray-500"
                        >解答（数値）</label
                    ><input
                        :value="answers[String(current.id)] ?? ''"
                        id="exam-answer"
                        inputmode="numeric"
                        :disabled="locked"
                        class="w-full rounded-xl border border-gray-200 px-4 py-3 text-lg font-bold focus:border-[#2864f0] focus:outline-none dark:border-gray-700 dark:bg-gray-800"
                        maxlength="100"
                        @input="
                            update(
                                current.id,
                                ($event.target as HTMLInputElement).value,
                                remaining > 10,
                            )
                        "
                        @blur="save"
                    />
                </div>
                <p
                    v-if="saveError && !expired"
                    role="alert"
                    class="mt-3 text-center text-sm font-medium text-rose-700 dark:text-rose-300"
                >
                    保存できませんでした。この画面を閉じず、通信を確認してください。
                    <button class="ml-2 underline" @click="save">再保存</button>
                </p>
                <p
                    v-else-if="leaveError"
                    role="alert"
                    class="mt-3 text-sm text-rose-700"
                >
                    模試一覧を開けませんでした。通信を確認して、もう一度お試しください。
                </p>
                <div class="mt-5 flex justify-between">
                    <button
                        :disabled="index === 0"
                        class="flex items-center rounded-xl border px-4 py-2 text-sm font-bold disabled:opacity-30"
                        @click="go(index - 1)"
                    >
                        <ChevronLeft class="size-4" />前へ</button
                    ><button
                        v-if="index < questions.length - 1"
                        class="flex items-center rounded-xl bg-[#2864f0] px-5 py-2 text-sm font-bold text-white"
                        @click="go(index + 1)"
                    >
                        次へ<ChevronRight class="size-4" /></button
                    ><button
                        v-else
                        class="rounded-xl bg-rose-500 px-5 py-2 text-sm font-bold text-white"
                        @click="confirmSubmission"
                    >
                        提出確認
                    </button>
                </div>
            </div>
            <MockNavigation
                :index="index"
                :questions="questions"
                :answers="answers"
                :answered-count="answeredCount"
                :first-blank="firstBlank"
                @go="go"
                @submit="confirmSubmission"
            />
        </main>
        <dialog
            ref="submission"
            aria-label="提出の確認"
            class="m-auto w-[min(92vw,28rem)] rounded-2xl bg-white p-5 text-slate-900 backdrop:bg-black/40 dark:bg-gray-900 dark:text-white"
            @cancel="
                (finishing || expired || submissionUnconfirmed) &&
                $event.preventDefault()
            "
        >
            <template v-if="submissionUnconfirmed">
                <h2 class="text-lg font-semibold">採点結果を確認できません</h2>
                <p role="alert" class="my-3 text-sm leading-6">
                    通信を確認して、受験状況を開き直してください。提出済みなら結果を表示し、未提出なら保存済みの解答から再開します。
                </p>
                <a
                    :href="attemptUrl"
                    class="block rounded-xl bg-blue-700 py-3 text-center font-semibold text-white"
                    >受験状況を確認</a
                >
            </template>
            <template v-else>
                <h2 class="text-lg font-semibold">
                    {{
                        remaining === 0
                            ? '制限時間になりました'
                            : '提出しますか？'
                    }}
                </h2>
                <p
                    class="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200"
                >
                    <template v-if="expired"
                        >制限時間内にサーバーに保存された解答で採点します。<span
                            v-if="dirty"
                            >保存を確認できていない入力があります。</span
                        ></template
                    >
                    <template v-else
                        >解答済み {{ answeredCount }} /
                        {{
                            questions.length
                        }}問。提出後は変更できません。</template
                    >
                </p>
                <p
                    v-if="!expired && firstBlank !== -1"
                    class="mt-2 text-sm font-medium text-amber-800 dark:text-amber-300"
                >
                    未回答の{{
                        questions.length - answeredCount
                    }}問は0点になります。
                </p>
                <p
                    v-if="saveError && !expired"
                    role="alert"
                    class="mt-2 text-sm text-rose-700 dark:text-rose-300"
                >
                    {{
                        '解答を保存できなかったため、提出していません。通信を確認し、もう一度提出してください。'
                    }}
                </p>
                <button
                    v-if="firstBlank !== -1 && remaining > 0"
                    class="mt-3 w-full rounded-lg bg-blue-50 p-3 font-bold text-blue-800"
                    :disabled="finishing"
                    @click="go(firstBlank)"
                >
                    未回答の問{{ firstBlank + 1 }}を確認する
                </button>
                <div class="mt-4 flex gap-3">
                    <button
                        v-if="!expired"
                        class="flex-1 rounded-xl border py-3 font-bold"
                        :disabled="locked"
                        @click="submission?.close()"
                    >
                        戻って確認</button
                    ><button
                        :disabled="finishing"
                        class="flex-1 rounded-xl bg-rose-700 py-3 font-semibold text-white"
                        @click="finish"
                    >
                        {{ finishing ? '採点中…' : '提出して採点' }}
                    </button>
                </div>
            </template>
        </dialog>
        <ReferenceSheetsModal
            :sheets="reference_sheets"
            :open="sheetsOpen"
            @close="sheetsOpen = false"
        />
    </div>
</template>
