<script setup lang="ts">
import { Head, Link } from '@inertiajs/vue3';
import { CheckCircle2, RotateCcw } from '@lucide/vue';
import { computed, ref } from 'vue';
import AnimatedNumber from '@/components/AnimatedNumber.vue';
import Kyuchan from '@/components/Kyuchan.vue';
import LearningCelebration from '@/components/LearningCelebration.vue';
import LearningCombo from '@/components/LearningCombo.vue';
import StudyQuestion from '@/components/study/StudyQuestion.vue';
import { useStudySession } from '@/composables/useStudySession';
import type { PlayerQuestion, ReferenceSheetData } from '@/types';

type ReviewQuestion = PlayerQuestion & { unit_name: string; box: number };

const props = defineProps<{
    questions: ReviewQuestion[];
    due_total: number;
    reference_sheets: ReferenceSheetData[];
}>();

const {
    index,
    current,
    progress,
    allAnswered,
    result,
    checking,
    errorMessage,
    needsRefresh,
    correctCount,
    rewards,
    check,
    next,
} = useStudySession(() => props.questions, { context: 'review' });
const { combo, bestCombo, earnedXp, reward } = rewards;
const finished = ref(false);
const remainingDue = computed(() =>
    Math.max(0, props.due_total - correctCount.value),
);

function finish() {
    if (!result.value || finished.value) {
        return;
    }

    finished.value = true;
    window.scrollTo(0, 0);
    rewards.complete(0, correctCount.value === props.questions.length);
}
</script>

<template>
    <Head title="復習" />
    <LearningCelebration v-if="!finished" :reward="reward" />

    <div
        v-if="questions.length === 0"
        class="flex min-h-[65vh] flex-col items-center justify-center text-center"
    >
        <Kyuchan mood="sleepy" effect="zzz" :size="140" />
        <h1 class="mt-3 text-xl font-semibold text-gray-700 dark:text-gray-100">
            今は復習する問題がありません
        </h1>
        <p class="mt-1 text-sm text-gray-400">
            次の復習日になったら、ここに問題が表示されます。
        </p>
        <Link
            href="/learn"
            class="mt-5 rounded-md bg-[#2864f0] px-6 py-3 font-semibold text-white shadow-sm"
            >新しいレッスンへ</Link
        >
    </div>

    <div
        v-else-if="finished"
        class="learning-result-hero flex min-h-[65vh] flex-col items-center justify-center rounded-2xl p-6 text-center"
    >
        <div class="reward-mascot-halo">
            <Kyuchan mood="clap" effect="confetti" :size="140" />
        </div>
        <span
            v-if="correctCount === questions.length"
            class="reward-perfect-badge"
            >✦ PERFECT · 全問正解 ✦</span
        >
        <CheckCircle2 class="mt-2 size-9 text-emerald-500" />
        <h1
            class="mt-2 text-2xl font-semibold text-gray-700 dark:text-gray-100"
        >
            {{ remainingDue ? '今回の復習結果' : '今日の復習が完了しました' }}
        </h1>
        <p class="mt-1 text-sm font-bold text-gray-500">
            {{ correctCount }} / {{ questions.length }} 問正解
        </p>
        <div class="mt-5 grid w-full max-w-sm grid-cols-2 gap-3">
            <div
                class="rounded-xl border border-amber-200 bg-white p-4 dark:border-amber-900 dark:bg-gray-900"
            >
                <p class="text-xs font-bold text-gray-500">獲得XP</p>
                <p
                    class="reward-result-number mt-1 text-4xl font-black text-amber-500"
                >
                    +<AnimatedNumber :value="earnedXp" />
                </p>
            </div>
            <div
                class="rounded-xl border border-orange-200 bg-white p-4 dark:border-orange-900 dark:bg-gray-900"
            >
                <p class="text-xs font-bold text-gray-500">最大連続正解</p>
                <p
                    class="reward-result-number mt-1 text-4xl font-black text-orange-500"
                >
                    <AnimatedNumber :value="bestCombo" /><span class="text-sm"
                        >問</span
                    >
                </p>
            </div>
        </div>
        <Link
            v-if="remainingDue > 0"
            href="/review"
            class="mt-5 flex items-center gap-2 rounded-md bg-rose-400 px-8 py-3 font-semibold text-white shadow-sm shadow-rose-500"
        >
            <RotateCcw class="size-4" />
            <template v-if="due_total > questions.length">
                次の復習へ（残り{{ remainingDue }}問）
            </template>
            <template v-else>間違えた問題をもう一度</template>
        </Link>
        <Link
            href="/dashboard"
            :class="[
                'rounded-md px-8 py-3 font-semibold shadow-sm',
                correctCount < questions.length
                    ? 'mt-2 border border-gray-200 bg-white text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200'
                    : 'mt-5 bg-emerald-400 text-white shadow-emerald-500',
            ]"
            >ホームへ</Link
        >
    </div>

    <template v-else>
        <div class="mb-5">
            <div class="mb-2 flex items-center justify-between">
                <div class="flex items-center gap-2">
                    <RotateCcw class="size-5 text-[#285ac8]" />
                    <h1
                        class="text-lg font-semibold text-gray-700 dark:text-gray-100"
                    >
                        今日の復習
                    </h1>
                </div>
                <span class="text-xs font-bold text-gray-400"
                    >{{ index + 1 }} / {{ questions.length }}</span
                >
            </div>
            <p
                v-if="due_total > questions.length"
                class="mb-2 text-sm text-slate-600 dark:text-slate-300"
            >
                復習は全{{ due_total }}問。今回は{{
                    questions.length
                }}問に取り組みます。
            </p>
            <div
                class="h-3 overflow-hidden rounded-full bg-blue-100 dark:bg-gray-800"
            >
                <div
                    class="h-full rounded-full bg-[#2864f0] transition-all"
                    :style="{ width: `${progress}%` }"
                />
            </div>
        </div>

        <LearningCombo :combo="combo" class="mb-4" />
        <div v-if="current" class="mx-auto max-w-2xl">
            <p
                class="mb-2 text-sm font-semibold text-blue-800 dark:text-blue-200"
            >
                {{ current.unit_name }}
            </p>
            <StudyQuestion
                :key="current.id"
                :question="current"
                review
                :sheets="reference_sheets"
                :result="result"
                :checking="checking"
                :last="allAnswered"
                :error="errorMessage"
                :needs-refresh="needsRefresh"
                @check="check"
                @next="allAnswered ? finish() : next()"
            />
        </div>
    </template>
</template>
