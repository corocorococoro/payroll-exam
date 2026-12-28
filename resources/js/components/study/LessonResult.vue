<script setup lang="ts">
import { Link } from '@inertiajs/vue3';
import { CheckCircle2, RotateCcw } from '@lucide/vue';
import { computed } from 'vue';
import AnimatedNumber from '@/components/AnimatedNumber.vue';
import Kyuchan from '@/components/Kyuchan.vue';
import { formatReviewDate } from '@/lib/date';
import type { LessonComplete, XpLevelReward } from '@/types';

const props = defineProps<{
    completion: LessonComplete;
    count: number;
    correctCount: number;
    bestCombo: number;
    earnedXp: number;
    levelUps: XpLevelReward[];
}>();
const study = computed(() => props.completion.study_result);
const guided = computed(() => study.value?.phase === 'guided');
const repeatExample = computed(() => guided.value && props.correctCount === 0);
const accuracy = computed(() =>
    props.count ? Math.round((props.correctCount / props.count) * 100) : 0,
);
const headline = computed(() => {
    if (!study.value) {
        return 'まとめ練習の結果';
    }

    if (repeatExample.value) {
        return '例題でもう一度確認しよう';
    }

    if (guided.value) {
        return '例題での練習が終わりました';
    }

    if (study.value.retained) {
        return '日を空けても解けた！';
    }

    if (study.value.passed) {
        return '自力で確認できた！';
    }

    return study.value.needs_more
        ? '残りの論点も確かめよう'
        : '例題で解き方を確認しよう';
});
</script>
<template>
    <div
        class="learning-result-hero flex flex-1 flex-col items-center justify-center gap-4 p-5 text-center"
    >
        <div class="reward-mascot-halo">
            <Kyuchan
                v-if="accuracy === 100 || study?.passed"
                mood="clap"
                effect="confetti"
                :size="104"
            />
            <Kyuchan v-else mood="study" :size="104" />
        </div>
        <span
            v-if="
                accuracy === 100 &&
                (!study ||
                    guided ||
                    completion.study_result?.independent_accuracy === 100)
            "
            class="reward-perfect-badge"
            >✦
            {{ guided ? '練習クリア · 全問正解' : 'PERFECT · 全問正解' }}
            ✦</span
        >
        <h1 class="text-2xl font-semibold text-gray-700 dark:text-gray-100">
            {{ headline }}
        </h1>

        <div v-if="!study" class="text-center">
            <p class="mb-2 text-xs font-bold text-gray-500">
                完了ボーナス {{ completion.crown_level }}/5回獲得
            </p>
            <div class="flex gap-1" aria-hidden="true">
                <CheckCircle2
                    v-for="i in 5"
                    :key="i"
                    :class="[
                        'size-8',
                        i <= completion.crown_level
                            ? 'fill-amber-100 text-amber-500'
                            : 'text-gray-200 dark:text-gray-700',
                    ]"
                />
            </div>
        </div>

        <p
            v-if="completion.study_result"
            class="max-w-sm text-sm leading-6 text-gray-500"
        >
            <template v-if="repeatExample"
                >手順を見直してから、自力での確認に進めます。</template
            >
            <template v-else-if="guided"
                >次は手助けを閉じて、思い出せるか確かめます。</template
            >
            <template v-else
                >手助けなしで正解
                {{ completion.study_result.independent_correct_count }} /
                {{ completion.study_result.question_count }}
                問。80%以上の正解と、単元内の各論点の自力正解を確認します。</template
            >
        </p>
        <Link
            v-if="!study && correctCount < count"
            href="/review"
            class="flex w-full max-w-sm items-center justify-center gap-2 rounded-md bg-blue-700 py-3 font-semibold text-white shadow-sm shadow-blue-500 transition hover:bg-blue-800 active:shadow-none"
        >
            <RotateCcw class="size-4" />
            今日の復習へ
        </Link>

        <Link
            v-if="repeatExample && study"
            :href="study.next_href + '?mode=guided'"
            class="w-full max-w-sm rounded-xl bg-blue-700 px-4 py-3 font-semibold text-white hover:bg-blue-800"
            >例題を見直す →</Link
        >
        <Link
            v-if="completion.study_result"
            :href="completion.study_result.next_href"
            class="w-full max-w-sm rounded-xl px-4 py-3 font-semibold"
            :class="
                repeatExample
                    ? 'border border-blue-300 text-blue-800 dark:text-blue-200'
                    : 'bg-blue-700 text-white hover:bg-blue-800'
            "
            >{{
                guided
                    ? '自力で確かめる'
                    : completion.study_result.passed
                      ? `次へ：${completion.study_result.next_name}`
                      : completion.study_result.needs_more
                        ? `残り${completion.study_result.remaining_concept_count}論点を確かめる`
                        : '例を見て、もう一度練習する'
            }}
            →</Link
        >
        <p
            v-if="
                completion.study_result?.review_due_at &&
                completion.study_result.passed
            "
            class="text-xs text-gray-500"
        >
            次の単元復習：{{
                formatReviewDate(completion.study_result.review_due_at)
            }}
        </p>
        <div class="grid w-full max-w-sm grid-cols-2 gap-3">
            <div
                class="rounded-md border border-amber-200 bg-white p-4 dark:border-amber-900 dark:bg-gray-900"
            >
                <p class="text-xs font-bold text-gray-400">獲得XP</p>
                <p
                    class="reward-result-number text-4xl font-black text-amber-500"
                >
                    +<AnimatedNumber :value="earnedXp" />
                </p>
                <p class="text-[10px] text-gray-400">
                    <template v-if="completion.bonus_xp > 0">
                        今回の完了ボーナス +{{ completion.bonus_xp }}
                    </template>
                    <template v-else-if="study"
                        >この段階のボーナスは獲得済み</template
                    >
                    <template v-else
                        >完了ボーナスは5回分すべて獲得済み</template
                    >
                </p>
            </div>
            <div
                class="rounded-md border border-emerald-200 bg-white p-4 dark:border-emerald-900 dark:bg-gray-900"
            >
                <p class="text-xs font-bold text-gray-400">正解率</p>
                <p
                    class="reward-result-number text-4xl font-black text-emerald-500"
                >
                    <AnimatedNumber :value="accuracy" />%
                </p>
                <p class="text-[10px] text-gray-400">
                    {{ correctCount }} / {{ count }} 問
                </p>
            </div>
        </div>

        <p
            v-if="bestCombo >= 2"
            class="text-sm font-bold text-orange-600 dark:text-orange-300"
        >
            🔥 ベスト記録 {{ bestCombo }}連続正解
        </p>

        <div
            v-if="levelUps.length"
            class="w-full max-w-sm rounded-lg border border-amber-200 bg-amber-50 p-4 text-left dark:border-amber-900 dark:bg-amber-950"
        >
            <p class="text-xs font-bold text-amber-600">レベルアップ！</p>
            <p class="mt-1 font-semibold text-gray-800 dark:text-gray-100">
                Lv.{{ levelUps[levelUps.length - 1].level }}
                {{ levelUps[levelUps.length - 1].title }}
            </p>
            <p class="mt-1 text-xs text-gray-500">
                {{ levelUps[levelUps.length - 1].message }}
            </p>
            <Link
                href="/league"
                class="mt-3 inline-flex text-xs font-bold text-[#285ac8]"
            >
                ごほうびを見る →
            </Link>
        </div>

        <div
            v-if="completion.goal_met"
            class="rounded-md bg-blue-100 px-4 py-2 text-sm font-bold text-[#285ac8] dark:bg-blue-950"
        >
            🔥 今日の目標を達成しました。{{
                completion.current_streak
            }}日連続です
        </div>
        <p v-else class="text-sm text-gray-500">
            今日の目標まであと
            {{ Math.max(0, completion.daily_goal - completion.today_xp) }}
            XPです
        </p>

        <Link
            href="/learn"
            class="flex min-h-11 items-center justify-center px-5 text-sm font-semibold text-blue-700 dark:text-blue-200"
            >学習一覧へ戻る</Link
        >
    </div>
</template>
