<script setup lang="ts">
import { Head, Link } from '@inertiajs/vue3';
import { X } from '@lucide/vue';
import { computed, ref } from 'vue';
import LearningCelebration from '@/components/LearningCelebration.vue';
import LearningCombo from '@/components/LearningCombo.vue';
import LearningExample from '@/components/LearningExample.vue';
import LessonIntro from '@/components/study/LessonIntro.vue';
import LessonResult from '@/components/study/LessonResult.vue';
import StudyQuestion from '@/components/study/StudyQuestion.vue';
import { studyError, useStudySession } from '@/composables/useStudySession';
import { useXpProgress } from '@/composables/useXpProgress';
import { postJson } from '@/lib/api';
import type {
    LessonComplete,
    LessonInfo,
    PlayerQuestion,
    ReferenceSheetData,
    StudyInfo,
    StudyProgress,
} from '@/types';

const props = defineProps<{
    lesson: LessonInfo;
    questions: PlayerQuestion[];
    reference_sheets: ReferenceSheetData[];
    study?: StudyInfo;
    resume?: StudyProgress;
}>();

const {
    index,
    current,
    progress,
    allAnswered,
    result,
    checking,
    loadingSupport,
    support,
    supportUsed,
    errorMessage,
    needsRefresh,
    correctCount,
    rewards,
    levelUps,
    collectLevels,
    check,
    next,
    showSupport,
} = useStudySession(() => props.questions, {
    context: 'lesson',
    lessonId: props.lesson.id,
    study: props.study,
    resume: props.resume,
});
const started = ref(
    !!(props.study ?? props.resume)?.answered_ids.length || supportUsed.value,
);
const completion = ref<LessonComplete | null>(null);
const finishing = ref(false);
const { combo, bestCombo, earnedXp, reward } = rewards;
const { sync: syncXp } = useXpProgress();
const guided = computed(() => props.study?.phase === 'guided');

function begin() {
    started.value = true;
    window.scrollTo(0, 0);
}

async function finish() {
    if (finishing.value) {
        return;
    }

    finishing.value = true;
    errorMessage.value = null;

    try {
        completion.value = await postJson<LessonComplete>(
            props.study
                ? `/study/${props.study.slug}/complete`
                : `/lessons/${props.lesson.id}/complete`,
            props.study ? { study_run_id: props.study.run_id } : {},
        );
        window.scrollTo(0, 0);
        syncXp(completion.value.xp_progress);

        collectLevels(completion.value.level_ups);
        rewards.complete(
            completion.value.xp_total_earned,
            correctCount.value === props.questions.length &&
                props.questions.length > 0,
        );
    } catch (error) {
        errorMessage.value = studyError(error);
    } finally {
        finishing.value = false;
    }
}
</script>

<template>
    <Head :title="lesson.name" />
    <LearningCelebration v-if="!completion" :reward="reward" />

    <div class="flex min-h-dvh flex-col bg-blue-50/60 dark:bg-gray-950">
        <LessonResult
            v-if="completion"
            :completion="completion"
            :count="questions.length"
            :correct-count="correctCount"
            :earned-xp="earnedXp"
            :best-combo="bestCombo"
            :level-ups="levelUps"
        />
        <LessonIntro
            v-else-if="!started"
            :lesson="lesson"
            :study="study"
            :count="questions.length"
            :guided="guided"
            @begin="begin"
        />
        <!-- プレイヤー画面 -->
        <template v-else>
            <header
                class="sticky top-0 z-10 bg-white/90 backdrop-blur dark:bg-gray-900/90"
            >
                <div
                    class="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3"
                >
                    <Link
                        href="/learn"
                        class="rounded-full p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                        aria-label="レッスンを終了する"
                    >
                        <X class="size-5" />
                    </Link>
                    <div
                        class="h-4 flex-1 overflow-hidden rounded-full bg-blue-100 dark:bg-gray-800"
                    >
                        <div
                            class="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 transition-all duration-500"
                            :style="{ width: `${progress}%` }"
                        />
                    </div>
                    <span class="text-xs font-bold text-gray-400"
                        >{{ allAnswered ? questions.length : index + 1 }}/{{
                            questions.length
                        }}</span
                    >
                </div>
                <LearningCombo :combo="combo" class="pb-2" />
            </header>

            <main
                class="mx-auto w-full max-w-2xl flex-1 px-4 pt-5"
                :class="
                    result || allAnswered
                        ? 'pb-6'
                        : errorMessage
                          ? 'pb-48'
                          : 'pb-28'
                "
            >
                <p class="mb-1 text-xs font-bold text-gray-400">
                    {{ lesson.unit_name }} / {{ lesson.name }}
                </p>

                <div
                    v-if="allAnswered && !result"
                    class="rounded-xl bg-white p-5 text-center dark:bg-gray-900"
                >
                    <p class="text-sm text-gray-600 dark:text-gray-300">
                        すべて解答済みです。結果を確認しましょう。
                    </p>
                    <p v-if="errorMessage" role="alert" class="text-rose-700">
                        {{ errorMessage }}
                    </p>
                    <button
                        :disabled="finishing"
                        class="mt-4 rounded-lg bg-[#2864f0] px-5 py-3 font-bold text-white"
                        @click="finish"
                    >
                        {{ finishing ? '確認中…' : '結果を見る' }}
                    </button>
                </div>
                <div v-else-if="current" class="flex flex-col gap-4">
                    <p v-if="study" class="text-xs font-bold text-[#285ac8]">
                        {{
                            supportUsed && !guided
                                ? '手助けつきの練習'
                                : lesson.focus_label
                        }}
                    </p>
                    <StudyQuestion
                        :key="current.id"
                        :question="current"
                        :sheets="reference_sheets"
                        :result="result"
                        :checking="checking"
                        :loading-support="loadingSupport"
                        :finishing="finishing"
                        :last="allAnswered"
                        :error="errorMessage"
                        :needs-refresh="needsRefresh"
                        @check="check"
                        @next="allAnswered ? finish() : next()"
                    >
                        <div
                            v-if="study && !support && !result"
                            class="flex flex-wrap items-center gap-2"
                        >
                            <button
                                :disabled="
                                    loadingSupport || checking || needsRefresh
                                "
                                class="self-start rounded-full border border-blue-200 bg-white px-3 py-2 text-xs font-bold text-[#285ac8] dark:border-blue-800 dark:bg-gray-900"
                                @click="showSupport"
                            >
                                {{
                                    loadingSupport
                                        ? '開いています…'
                                        : '手助けを見る'
                                }}
                            </button>
                            <p
                                v-if="!guided"
                                class="text-xs leading-5 text-slate-600 dark:text-slate-300"
                            >
                                {{
                                    supportUsed
                                        ? '手助けを使ったため、今回の残りの問題はすべて自力正解の対象外です。'
                                        : '手助けを使うと、この問題と今回の残りの問題はすべて自力正解の対象外になります。'
                                }}
                            </p>
                        </div>
                        <section v-if="support" class="space-y-3">
                            <p
                                class="rounded-lg bg-amber-50 p-3 text-xs leading-6 text-amber-800 dark:bg-amber-950 dark:text-amber-200"
                            >
                                {{
                                    guided
                                        ? '手助けつきで練習します。'
                                        : 'この問題と今回の残りの問題はすべて自力正解の対象外です。'
                                }}{{ support.memory_tip }}
                            </p>
                            <ol
                                class="space-y-1 text-xs leading-6 text-gray-600 dark:text-gray-300"
                            >
                                <li
                                    v-for="(step, i) in support.approach"
                                    :key="step"
                                >
                                    {{ i + 1 }}. {{ step }}
                                </li>
                            </ol>
                            <LearningExample
                                v-if="support.example"
                                :example="support.example"
                                :key="current.id"
                            />
                        </section>
                    </StudyQuestion>
                </div>
            </main>
        </template>
    </div>
</template>
