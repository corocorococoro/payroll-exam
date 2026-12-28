<script setup lang="ts">
import { Link } from '@inertiajs/vue3';
import { computed, onMounted, useTemplateRef } from 'vue';
import AnimatedNumber from '@/components/AnimatedNumber.vue';
import Kyuchan from '@/components/Kyuchan.vue';
import { formatReviewDate } from '@/lib/date';
import type { AnswerResult, PlayerQuestion } from '@/types';

const props = defineProps<{
    result: AnswerResult;
    question: PlayerQuestion;
    review: boolean;
}>();
const level = computed(() => props.result.level_ups.at(-1));
const correctAnswer = computed(() => {
    const key = props.result.correct_answer;
    const option = props.question.choices?.find((choice) => choice.key === key);

    return option
        ? `${key}　${option.text}`
        : props.question.type === 'numeric'
          ? `${key}円`
          : key;
});
const feedback = useTemplateRef<HTMLElement>('feedback');
onMounted(() => {
    feedback.value?.focus({ preventScroll: true });
    feedback.value?.scrollIntoView({ block: 'start' });
});
</script>

<template>
    <section
        ref="feedback"
        tabindex="-1"
        aria-labelledby="answer-outcome"
        :class="[
            'learning-feedback scroll-mt-36 rounded-xl border p-4 text-sm leading-6 text-slate-700 outline-none dark:text-slate-200',
            result.correct
                ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950'
                : 'border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950',
        ]"
    >
        <div class="flex items-center gap-3">
            <Kyuchan
                :mood="result.correct ? 'approve' : 'curious'"
                :effect="result.correct ? 'sparkle' : 'question'"
                :size="54"
            />
            <div>
                <h2
                    id="answer-outcome"
                    :class="[
                        'text-lg font-bold',
                        result.correct
                            ? 'text-emerald-800 dark:text-emerald-200'
                            : 'text-rose-800 dark:text-rose-200',
                    ]"
                >
                    {{ result.correct ? '正解！' : '不正解' }}
                    <span v-if="result.correct" class="ml-1 text-sm">
                        <template v-if="result.xp_earned > 0"
                            >+<AnimatedNumber
                                :value="result.xp_earned"
                                :duration="450"
                            />
                            XP</template
                        >
                        <template v-else>XP獲得済み</template>
                    </span>
                </h2>
                <p v-if="result.assisted && result.correct">
                    手助けを使って解けました。後日、自力でも確かめます。
                </p>
                <p v-if="!result.correct && !review">
                    今日の復習に追加しました
                </p>
            </div>
        </div>
        <p v-if="!result.correct" class="mt-3 font-bold">
            正しい答え　{{ correctAnswer }}
        </p>
        <p
            v-if="result.selected_feedback"
            class="mt-3 rounded-lg bg-rose-100 px-3 py-2 text-rose-900 dark:bg-rose-900/50 dark:text-rose-100"
        >
            <strong class="block">この選択肢が違う理由</strong
            >{{ result.selected_feedback }}
        </p>
        <p class="mt-3 whitespace-pre-line">{{ result.explanation }}</p>
        <p
            v-if="result.common_mistake"
            class="mt-3 text-amber-900 dark:text-amber-200"
        >
            <strong>よくあるミス　</strong>{{ result.common_mistake }}
        </p>
        <details v-if="result.official_sources.length" class="mt-2">
            <summary class="cursor-pointer py-2 font-semibold">
                関連する公式資料（{{ result.official_sources.length }}件）
            </summary>
            <a
                v-for="source in result.official_sources"
                :key="source.url"
                :href="source.url"
                class="block py-2 text-blue-800 underline underline-offset-4 dark:text-blue-200"
                target="_blank"
                rel="noopener noreferrer"
                >{{ source.label }}</a
            >
        </details>
        <p class="mt-2 font-semibold">
            次回の復習　{{ formatReviewDate(result.next_review_at) }}
        </p>
        <p
            v-if="result.xp_bonus_earned > 0"
            class="mt-2 font-semibold text-amber-800 dark:text-amber-200"
        >
            クエスト達成 +{{ result.xp_bonus_earned }} XP
        </p>
        <p v-if="level" class="mt-2">
            <strong>Lv.{{ level.level }} {{ level.title }}</strong>
            になりました！
            <Link v-if="review" href="/league" class="ml-1 font-bold underline"
                >ごほうびを見る</Link
            >
        </p>
    </section>
</template>
