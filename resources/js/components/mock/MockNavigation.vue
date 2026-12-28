<script setup lang="ts">
import { Grid3X3, X } from '@lucide/vue';
import { ref } from 'vue';

defineProps<{
    questions: { id: number; position: number }[];
    answers: Record<string, string>;
    index: number;
    firstBlank: number;
    answeredCount: number;
}>();
const emit = defineEmits<{ go: [index: number]; submit: [] }>();
const navigationOpen = ref(false);

function go(index: number) {
    navigationOpen.value = false;
    emit('go', index);
}
</script>
<template>
    <aside
        @keydown.esc="navigationOpen = false"
        :class="
            navigationOpen
                ? 'fixed inset-4 top-20 z-30 overflow-y-auto shadow-xl'
                : 'hidden'
        "
        class="rounded-lg border border-gray-100 bg-white p-4 md:static md:block md:shadow-none dark:border-gray-800 dark:bg-gray-900"
        aria-label="問題一覧"
    >
        <div class="mb-3 flex justify-between">
            <h2 class="font-semibold">解答状況</h2>
            <span class="text-xs text-gray-600 dark:text-gray-300"
                >{{ answeredCount }}/{{ questions.length }}</span
            >
            <button
                class="md:hidden"
                aria-label="問題一覧を閉じる"
                @click="navigationOpen = false"
            >
                <X class="size-5" />
            </button>
        </div>
        <button
            v-if="firstBlank !== -1"
            class="mb-3 w-full rounded-md bg-blue-50 px-2 py-2 text-sm font-semibold text-blue-800"
            @click="go(firstBlank)"
        >
            未回答 {{ questions.length - answeredCount }}問を確認
        </button>
        <div class="grid grid-cols-5 gap-2">
            <button
                v-for="(question, i) in questions"
                :key="question.id"
                :aria-label="`問${question.position} ${answers[String(question.id)]?.trim() ? '解答済み' : '未回答'}`"
                :aria-current="i === index ? 'step' : undefined"
                :class="[
                    'aspect-square rounded-lg text-xs font-bold',
                    i === index ? 'ring-2 ring-[#2864f0]' : '',
                    answers[String(question.id)]?.trim()
                        ? 'bg-[#2864f0] text-white'
                        : 'border border-dashed border-slate-400 text-slate-700 dark:text-slate-200',
                ]"
                @click="go(i)"
            >
                {{ question.position }}
            </button>
        </div>
        <button
            class="mt-5 w-full rounded-xl bg-rose-500 py-2.5 text-sm font-semibold text-white"
            @click="
                navigationOpen = false;
                emit('submit');
            "
        >
            採点する
        </button>
    </aside>

    <nav
        class="fixed inset-x-0 bottom-0 border-t bg-white p-3 md:hidden dark:border-gray-800 dark:bg-gray-900"
    >
        <button
            class="mx-auto flex items-center gap-2 rounded-xl bg-[#2864f0] px-5 py-2.5 text-sm font-semibold text-white"
            :aria-expanded="navigationOpen"
            @click="navigationOpen = !navigationOpen"
        >
            <Grid3X3 class="size-4" />解答状況 {{ answeredCount }}/{{
                questions.length
            }}
        </button>
    </nav>
</template>
