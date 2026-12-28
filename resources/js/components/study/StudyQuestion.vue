<script setup lang="ts">
import { BookOpen } from '@lucide/vue';
import { computed, ref } from 'vue';
import ReferenceSheetsModal from '@/components/ReferenceSheetsModal.vue';
import AnswerFeedback from '@/components/study/AnswerFeedback.vue';
import { normalizeAnswer } from '@/lib/normalizeAnswer';
import type { AnswerResult, PlayerQuestion, ReferenceSheetData } from '@/types';

const props = defineProps<{
    question: PlayerQuestion;
    sheets: ReferenceSheetData[];
    result: AnswerResult | null;
    checking: boolean;
    needsRefresh: boolean;
    last: boolean;
    error: string | null;
    review?: boolean;
    loadingSupport?: boolean;
    finishing?: boolean;
}>();
const emit = defineEmits<{ check: [answer: string]; next: [] }>();
const sheetsOpen = ref(false);
const input = ref('');
const answer = computed(() =>
    props.question.type === 'choice'
        ? input.value
        : normalizeAnswer(input.value),
);
const canCheck = computed(
    () =>
        answer.value !== '' &&
        !props.checking &&
        !props.needsRefresh &&
        !props.loadingSupport &&
        !props.result,
);
function reloadProgress() {
    window.location.reload();
}

function submit() {
    if (canCheck.value) {
        emit('check', answer.value);
    }
}

function optionClass(key: string) {
    if (props.result?.correct_answer === key) {
        return 'answer-success border-emerald-500 bg-emerald-50 dark:bg-emerald-950';
    }

    if (input.value === key) {
        return props.result
            ? 'border-rose-500 bg-rose-50 dark:bg-rose-950'
            : 'border-blue-600 bg-blue-50 ring-1 ring-blue-600 dark:bg-blue-950';
    }

    return 'border-slate-200 bg-white enabled:hover:border-blue-400 dark:border-slate-700 dark:bg-slate-900';
}
</script>

<template>
    <div class="flex flex-col gap-4">
        <section
            class="rounded-xl border border-blue-100 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900"
        >
            <p
                id="question-text"
                class="text-base leading-7 font-medium whitespace-pre-wrap text-slate-900 dark:text-slate-100"
            >
                {{ question.question_text }}
            </p>
            <button
                v-if="
                    question.is_calculation ||
                    question.reference_sheet_slugs.length
                "
                class="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-50 px-3 text-sm font-semibold text-blue-800 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-200"
                @click="sheetsOpen = true"
            >
                <BookOpen class="size-4" /> 資料集を開く
            </button>
        </section>
        <slot />
        <form class="flex flex-col gap-3" @submit.prevent="submit">
            <div
                v-if="question.type === 'choice'"
                role="group"
                aria-labelledby="question-text"
                class="flex flex-col gap-2"
            >
                <button
                    v-for="choice in question.choices"
                    :key="choice.key"
                    type="button"
                    :aria-pressed="input === choice.key"
                    :disabled="!!result || checking || needsRefresh"
                    :class="[
                        'flex items-start gap-3 rounded-xl border p-3.5 text-left text-sm leading-6 font-medium text-slate-800 transition-colors dark:text-slate-100',
                        optionClass(choice.key),
                    ]"
                    @click="input = choice.key"
                >
                    <span
                        :class="[
                            'flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold',
                            input === choice.key
                                ? 'bg-blue-700 text-white'
                                : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
                        ]"
                    >
                        {{ choice.key }}
                    </span>
                    <span class="pt-0.5">{{ choice.text }}</span>
                    <span
                        v-if="result && result.correct_answer === choice.key"
                        class="ml-auto shrink-0 font-bold text-emerald-800 dark:text-emerald-200"
                        >正解</span
                    >
                    <span
                        v-else-if="result && input === choice.key"
                        class="ml-auto shrink-0 font-bold text-rose-800 dark:text-rose-200"
                        >誤答</span
                    >
                </button>
            </div>
            <label
                v-else
                class="block text-sm font-semibold text-slate-700 dark:text-slate-100"
            >
                答え（円）
                <input
                    :id="review ? 'review-answer' : 'numeric-answer'"
                    v-model="input"
                    type="text"
                    inputmode="numeric"
                    autocomplete="off"
                    :disabled="!!result || checking || needsRefresh"
                    placeholder="例　45,000"
                    class="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg font-bold focus:border-blue-600 dark:border-slate-700 dark:bg-slate-900"
                />
            </label>
            <div
                v-if="!result"
                :class="
                    review
                        ? ''
                        : 'fixed inset-x-0 bottom-0 z-10 border-t border-blue-100 bg-white/95 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur dark:border-slate-800 dark:bg-slate-900/95'
                "
            >
                <div class="mx-auto max-w-2xl">
                    <p
                        v-if="error"
                        role="alert"
                        class="mb-2 text-sm font-semibold text-rose-700 dark:text-rose-200"
                    >
                        {{ error }}
                    </p>
                    <button
                        v-if="needsRefresh"
                        class="w-full rounded-lg bg-blue-700 py-3 font-semibold text-white"
                        type="button"
                        @click="reloadProgress"
                    >
                        記録を確認して再開
                    </button>
                    <button
                        v-else
                        class="w-full rounded-lg bg-blue-700 py-3 font-semibold text-white shadow-sm enabled:hover:bg-blue-800 disabled:opacity-50"
                        :disabled="!canCheck"
                        type="submit"
                    >
                        {{ checking ? '確認中…' : '答え合わせ' }}
                    </button>
                </div>
            </div>
        </form>
        <template v-if="result">
            <AnswerFeedback
                :question="question"
                :result="result"
                :review="review"
            />
            <p
                v-if="error"
                role="alert"
                class="text-sm font-semibold text-rose-700 dark:text-rose-200"
            >
                {{ error }}
            </p>
            <button
                class="w-full rounded-lg bg-blue-700 py-3 font-semibold text-white shadow-sm enabled:hover:bg-blue-800 disabled:opacity-50"
                :disabled="finishing"
                @click="emit('next')"
            >
                {{ finishing ? '確認中…' : last ? '結果を見る' : '次へ' }}
            </button>
        </template>
        <ReferenceSheetsModal
            :sheets="sheets"
            :open="sheetsOpen"
            show-mascot
            @close="sheetsOpen = false"
        />
    </div>
</template>
