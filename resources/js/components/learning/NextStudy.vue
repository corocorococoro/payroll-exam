<script setup lang="ts">
import { Link } from '@inertiajs/vue3';
import { ArrowRight, BookOpen, Timer, RotateCcw } from '@lucide/vue';
import Kyuchan from '@/components/Kyuchan.vue';
import type { StudyPlan } from '@/types';

defineProps<{ plan: StudyPlan; compact?: boolean }>();
const labels = {
    guided: ['例題で練習', '例題から始める'],
    check: ['自力で確認', '自分で解いてみる'],
    spaced: ['後日の確認', 'もう一度解く'],
    exam: ['受験中', '模試を再開する'],
    mock: ['実力を確認', '模試を選ぶ'],
    review: ['今日の復習', '復習を始める'],
    waiting: ['公開状況', '学習一覧へ'],
};
</script>

<template>
    <section
        class="relative isolate overflow-hidden rounded-3xl border border-blue-100 bg-gradient-to-br from-white via-blue-50 to-sky-100 p-5 dark:border-blue-900 dark:from-slate-900 dark:via-blue-950 dark:to-slate-900"
        :class="compact ? 'sm:p-6' : 'sm:p-8'"
    >
        <div class="flex items-center gap-2 sm:gap-6">
            <div class="min-w-0 flex-1">
                <p
                    class="mb-2 flex flex-wrap items-center gap-2 text-xs font-bold text-blue-800 dark:text-blue-200"
                >
                    <component
                        :is="
                            plan.kind === 'exam'
                                ? Timer
                                : plan.kind === 'review'
                                  ? RotateCcw
                                  : BookOpen
                        "
                        class="size-4"
                    />
                    {{
                        plan.kind === 'review'
                            ? '復習待ち ' + plan.review_due + '問'
                            : labels[plan.kind][0]
                    }}
                    <span
                        v-if="plan.next_module"
                        class="rounded-full bg-white px-2.5 py-1 text-blue-800"
                        >最大{{ plan.next_module.count }}問</span
                    >
                </p>
                <component
                    :is="compact ? 'h2' : 'h1'"
                    class="text-xl font-bold tracking-tight text-balance sm:text-3xl"
                    >{{ plan.title }}</component
                >
                <p
                    class="mt-2 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-300"
                >
                    {{ plan.detail }}
                </p>
            </div>
            <div class="sm:hidden"><Kyuchan mood="point" :size="82" /></div>
            <div class="hidden sm:mr-10 sm:block">
                <Kyuchan
                    :mood="plan.kind === 'exam' ? 'confident' : 'study'"
                    :size="compact ? 106 : 140"
                />
            </div>
        </div>
        <Link
            :href="plan.next_action_href"
            :title="plan.next_action_label"
            class="mt-4 flex min-h-12 w-full items-center justify-center gap-3 rounded-xl bg-blue-700 px-7 py-3 font-semibold text-white transition hover:bg-blue-800 sm:mt-2 sm:w-fit"
        >
            {{ labels[plan.kind][1] }}
            <ArrowRight class="size-4" aria-hidden="true" />
        </Link>
    </section>
</template>
