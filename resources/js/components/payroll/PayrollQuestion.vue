<script setup lang="ts">
import type { Grade, Task } from './types';
defineProps<{
    task: Task;
    i: number;
    error?: string;
    disabled: boolean;
    result?: Grade['results'][number];
}>();
const answer = defineModel<string>({ required: true });
</script>
<template>
    <section
        tabindex="-1"
        :id="'answer-' + i"
        :class="{ 'ring-2 ring-rose-500': error }"
        class="scroll-mt-48 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900"
    >
        <p
            v-if="error"
            role="alert"
            :id="'error-' + i"
            class="mb-2 font-semibold text-rose-700 dark:text-rose-300"
        >
            {{ error }}
        </p>
        <fieldset :disabled="disabled" class="min-w-0">
            <legend class="mb-3 text-sm leading-6 font-semibold">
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
                        answer === opt
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-950'
                            : 'border-slate-200 dark:border-slate-700'
                    "
                >
                    <input
                        v-model="answer"
                        type="radio"
                        :name="'task' + i"
                        :value="opt"
                        class="mt-1.5 shrink-0"
                        required
                        :aria-invalid="!!error"
                        :aria-describedby="error ? 'error-' + i : undefined"
                    />{{ opt }}</label
                >
            </div>
            <label v-else class="flex items-center gap-2 text-sm"
                ><input
                    v-model="answer"
                    inputmode="numeric"
                    required
                    :aria-invalid="!!error"
                    :aria-describedby="error ? 'error-' + i : undefined"
                    :aria-label="'問' + (i + 1) + 'の解答'"
                    placeholder="数字で入力"
                    class="w-full rounded-lg border border-slate-300 px-3 py-2 text-right text-base tabular-nums dark:border-slate-600"
                />{{ task.unit }}</label
            >
        </fieldset>
        <div v-if="result" class="mt-4 border-t pt-3 text-sm leading-6">
            <strong
                :class="
                    result.correct
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-orange-800 dark:text-orange-300'
                "
                >{{ result.correct ? '正解' : '要確認' }} ・ {{ result.answer
                }}{{ task.unit }}</strong
            >
            <p class="mt-1 whitespace-pre-line">
                {{ result.explanation }}
            </p>
        </div>
    </section>
</template>
