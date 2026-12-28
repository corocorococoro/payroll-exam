<script setup lang="ts">
import { Head, Link, router } from '@inertiajs/vue3';
import {
    Clock3,
    FileCheck2,
    Gauge,
    Play,
    RotateCcw,
    Trophy,
} from '@lucide/vue';
import { nextTick, ref } from 'vue';
import KyuchanMoment from '@/components/KyuchanMoment.vue';

type Exam = {
    id: number;
    name: string;
    description: string | null;
    time_limit_minutes: number;
    passing_score: number;
    question_count: number;
    active_attempt_id: number | null;
    best_score: number | null;
    attempt_count: number;
    scores: number[];
};

defineProps<{ exams: Exam[] }>();
const confirmStart = ref<HTMLDialogElement>();
const selected = ref<Exam | null>(null);
const startUnconfirmed = ref(false);
const duration = ref<'standard' | 'compressed'>('standard');
async function choose(exam: Exam, mode: 'standard' | 'compressed') {
    selected.value = exam;
    duration.value = mode;
    await nextTick();
    confirmStart.value?.showModal();
}
const starting = ref<number | null>(null);

function start(exam: Exam, mode: 'standard' | 'compressed') {
    if (starting.value !== null || startUnconfirmed.value) {
        return;
    }

    // 応答が失われても、開始自体はサーバーで成立している場合がある。
    function failed() {
        startUnconfirmed.value = true;

        return false;
    }
    starting.value = exam.id;
    router.post(
        `/mock-exams/${exam.id}/attempts`,
        { mode },
        {
            onHttpException: failed,
            onNetworkError: failed,
            onCancel: failed,
            onError: failed,
            onFinish: () => {
                starting.value = null;

                if (!startUnconfirmed.value) {
                    confirmStart.value?.close();
                }
            },
        },
    );
}
</script>

<template>
    <Head title="模擬試験" />
    <div
        class="mb-5 rounded-lg bg-gradient-to-br from-blue-100 to-sky-100 p-5 dark:from-blue-950 dark:to-sky-950"
    >
        <div class="grid items-center gap-3 sm:grid-cols-[1fr_230px]">
            <div class="flex items-center gap-3">
                <div
                    class="flex size-12 items-center justify-center rounded-md bg-white text-[#285ac8] shadow-sm dark:bg-gray-900"
                >
                    <FileCheck2 class="size-7" />
                </div>
                <div>
                    <h1
                        class="text-xl font-semibold text-gray-700 dark:text-gray-100"
                    >
                        2級 模擬試験
                    </h1>
                    <p class="text-xs text-gray-500">
                        40問・100点満点・合格基準70点
                    </p>
                </div>
            </div>
            <KyuchanMoment
                mood="confident"
                message="合格の目安を知りたいときは、初回に120分を選びましょう。"
                :size="84"
                compact
                class="mt-3 sm:mt-0"
            />
        </div>
    </div>

    <p
        v-if="!exams.length"
        role="status"
        class="rounded-xl bg-white p-5 dark:bg-gray-900"
    >
        現在受けられる模試はありません。<Link
            href="/learn"
            class="text-blue-700 dark:text-blue-300"
            >単元で練習する →</Link
        >
    </p>
    <div class="space-y-4">
        <section
            v-for="exam in exams"
            :key="exam.id"
            class="rounded-lg border border-blue-100 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
        >
            <div class="flex items-start justify-between gap-3">
                <div>
                    <div class="flex flex-wrap items-center gap-2">
                        <h2
                            class="font-semibold text-gray-700 dark:text-gray-100"
                        >
                            {{ exam.name }}
                        </h2>
                        <span
                            class="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-sky-950 dark:text-sky-300"
                            >{{
                                exam.active_attempt_id
                                    ? '受験中'
                                    : exam.attempt_count === 0
                                      ? '初回'
                                      : '再受験'
                            }}</span
                        >
                    </div>
                    <p class="mt-1 text-xs leading-relaxed text-gray-400">
                        {{ exam.description }}
                    </p>
                </div>
                <div
                    v-if="exam.best_score !== null"
                    :class="[
                        'shrink-0 rounded-md px-3 py-2 text-center',
                        exam.best_score >= exam.passing_score
                            ? 'bg-emerald-100 text-emerald-600'
                            : 'bg-blue-100 text-[#285ac8]',
                    ]"
                >
                    <p class="text-[10px] font-bold">最高点</p>
                    <p class="text-xl font-semibold">{{ exam.best_score }}点</p>
                </div>
            </div>
            <div class="my-4 grid grid-cols-3 gap-2 text-center text-xs">
                <div class="rounded-xl bg-gray-50 p-2 dark:bg-gray-800">
                    <Clock3 class="mx-auto mb-1 size-4 text-[#2864f0]" />{{
                        exam.time_limit_minutes
                    }}分
                </div>
                <div class="rounded-xl bg-gray-50 p-2 dark:bg-gray-800">
                    <FileCheck2 class="mx-auto mb-1 size-4 text-sky-400" />{{
                        exam.question_count
                    }}問
                </div>
                <div class="rounded-xl bg-gray-50 p-2 dark:bg-gray-800">
                    <Trophy class="mx-auto mb-1 size-4 text-amber-400" />{{
                        exam.passing_score
                    }}点
                </div>
            </div>
            <div
                v-if="exam.scores.length > 1"
                class="mb-4 flex h-12 items-end gap-1 rounded-xl bg-gray-50 px-2 pt-2 dark:bg-gray-800"
            >
                <div
                    v-for="(score, i) in exam.scores"
                    :key="i"
                    class="flex-1 rounded-t bg-blue-300"
                    :style="{ height: `${Math.max(4, score)}%` }"
                    :title="`${score}点`"
                />
            </div>
            <Link
                v-if="exam.active_attempt_id"
                :href="`/mock-attempts/${exam.active_attempt_id}`"
                class="flex w-full items-center justify-center gap-2 rounded-md bg-[#2864f0] py-3 font-semibold text-white shadow-sm"
                ><RotateCcw class="size-4" />途中から再開</Link
            >
            <div v-else class="grid grid-cols-2 gap-3">
                <button
                    :disabled="starting !== null"
                    class="flex items-center justify-center gap-1 rounded-md bg-[#2864f0] py-3 text-sm font-semibold text-white shadow-sm active:shadow-none"
                    @click="choose(exam, 'standard')"
                >
                    <Play class="size-4" />本番形式 120分</button
                ><button
                    :disabled="starting !== null"
                    class="flex items-center justify-center gap-1 rounded-md border border-blue-300 py-3 text-sm font-semibold text-blue-800 active:shadow-none dark:text-blue-200"
                    @click="choose(exam, 'compressed')"
                >
                    <Gauge class="size-4" />短縮版（90分）
                </button>
            </div>
        </section>
    </div>
    <dialog
        ref="confirmStart"
        @cancel="starting !== null && $event.preventDefault()"
        aria-labelledby="start-title"
        class="m-auto w-[min(92vw,28rem)] rounded-2xl bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-950/50 dark:bg-slate-900 dark:text-white"
    >
        <div v-if="startUnconfirmed">
            <h2 id="start-title" class="text-lg font-bold">
                受験の開始を確認できません
            </h2>
            <p role="alert" class="my-3 text-sm leading-6">
                すでに開始されている場合は、制限時間が進んでいます。通信を確認して一覧を更新し、「途中から再開」があれば選んでください。
            </p>
            <a
                href="/mock-exams"
                class="block rounded-xl bg-blue-700 py-3 text-center font-semibold text-white"
                >模試一覧を更新</a
            >
        </div>
        <div v-else-if="selected">
            <p class="text-sm font-semibold text-blue-700 dark:text-blue-300">
                {{ selected.name }}
            </p>
            <h2 id="start-title" class="mt-2 text-xl font-bold">
                {{
                    duration === 'standard' ? selected.time_limit_minutes : 90
                }}分の模試を始めますか？
            </h2>
            <p class="my-3 text-sm leading-6">
                開始すると、画面を閉じても時間が進みます。解答は自動保存され、時間切れで採点されます。
            </p>
            <p
                class="rounded-xl bg-amber-50 p-3 text-sm leading-6 text-amber-950"
            >
                {{
                    selected.attempt_count
                        ? '再受験は合格の目安に含まれません。'
                        : duration === 'compressed'
                          ? '初回に90分を選ぶと、この回はあとで120分で受け直しても初見の合格判定には使えません。'
                          : '合格の目安には、異なる模試2回の初回120分の結果を使います。'
                }}
            </p>
            <div class="mt-5 flex gap-3">
                <button
                    class="flex-1 rounded-xl border py-3"
                    :disabled="starting !== null"
                    @click="confirmStart?.close()"
                >
                    選び直す
                </button>
                <button
                    class="flex-1 rounded-xl bg-blue-700 py-3 font-semibold text-white"
                    :disabled="starting !== null"
                    @click="start(selected, duration)"
                >
                    {{ starting !== null ? '開始中…' : '開始する' }}
                </button>
            </div>
        </div>
    </dialog>
</template>
