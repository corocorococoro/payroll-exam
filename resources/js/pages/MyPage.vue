<script setup lang="ts">
import { Head, Link } from '@inertiajs/vue3';
import {
    Settings,
    RotateCcw,
    ShieldCheck,
    Sparkles,
    Trophy,
} from '@lucide/vue';
import AccuracyPanel from '@/components/learning/AccuracyPanel.vue';
import QuestPanel from '@/components/learning/QuestPanel.vue';
import type { Stats } from '@/types';

type HeatmapDay = { date: string; xp: number; goal_met: boolean };
const props = defineProps<{
    summary: Pick<
        Stats,
        | 'daily_goal'
        | 'total_xp'
        | 'current_streak'
        | 'streak_freezes'
        | 'days_to_exam'
        | 'xp_progress'
    > & { longest_streak: number; review_due: number };
    accuracy_by_unit: InstanceType<
        typeof AccuracyPanel
    >['$props']['accuracy_by_unit'];
    heatmap: HeatmapDay[];
    quests: InstanceType<typeof QuestPanel>['$props']['quests'];
}>();
function heatLevel(day: HeatmapDay): string {
    if (day.xp === 0) {
        return 'bg-gray-100 dark:bg-gray-800';
    }

    if (day.goal_met) {
        return 'bg-emerald-500';
    }

    if (day.xp >= props.summary.daily_goal * 0.6) {
        return 'bg-emerald-300';
    }

    return 'bg-emerald-200 dark:bg-emerald-900';
}
</script>

<template>
    <Head title="マイページ" />
    <div class="mx-auto max-w-4xl">
        <header class="mb-5 flex items-center justify-between gap-3">
            <div>
                <h1 class="text-2xl font-bold">マイページ</h1>
                <p class="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    連続 {{ summary.current_streak }}日 ・ 合計
                    {{ summary.total_xp }} XP
                </p>
            </div>
            <Link
                href="/settings/profile"
                class="flex min-h-11 items-center gap-2 rounded-xl border bg-white px-4 text-sm font-semibold dark:bg-gray-900"
                ><Settings class="size-4" />設定</Link
            >
        </header>
        <div class="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Link
                href="/league"
                class="rounded-md border border-amber-100 bg-white p-3 dark:border-gray-800 dark:bg-gray-900"
            >
                <Sparkles class="mb-1 size-5 text-amber-500" />
                <p
                    class="text-xl font-semibold text-gray-700 dark:text-gray-100"
                >
                    Lv.{{ summary.xp_progress.level }}
                </p>
                <p
                    class="truncate text-xs font-bold text-gray-600 dark:text-gray-300"
                >
                    {{ summary.xp_progress.title }}
                    <template v-if="summary.xp_progress.xp_to_next !== null">
                        ・あと{{ summary.xp_progress.xp_to_next }} XP
                    </template>
                </p>
            </Link>
            <div
                class="rounded-md border border-sky-100 bg-white p-3 dark:border-gray-800 dark:bg-gray-900"
            >
                <ShieldCheck class="mb-1 size-5 text-sky-500" />
                <p
                    class="text-xl font-semibold text-gray-700 dark:text-gray-100"
                >
                    {{ summary.streak_freezes }}枚
                </p>
                <p class="text-xs font-bold text-gray-600 dark:text-gray-300">
                    連続記録のお休み券
                </p>
                <p
                    class="mt-1 text-xs leading-tight text-gray-600 dark:text-gray-300"
                >
                    休んだ日に自動で使います
                </p>
            </div>
            <Link
                href="/review"
                class="rounded-md border border-blue-100 bg-white p-3 transition dark:border-gray-800 dark:bg-gray-900"
            >
                <RotateCcw class="mb-1 size-5 text-[#285ac8]" />
                <p
                    class="text-xl font-semibold text-gray-700 dark:text-gray-100"
                >
                    {{ summary.review_due }}問
                </p>
                <p class="text-xs font-bold text-gray-600 dark:text-gray-300">
                    今日の復習
                </p>
            </Link>
            <Link
                href="/settings/learning"
                class="rounded-md border border-rose-100 bg-white p-3 dark:border-gray-800 dark:bg-gray-900"
            >
                <Trophy class="mb-1 size-5 text-rose-500" />
                <p
                    class="text-xl font-semibold text-gray-700 dark:text-gray-100"
                >
                    {{
                        summary.days_to_exam === null ||
                        summary.days_to_exam < 0
                            ? '日程設定'
                            : summary.days_to_exam === 0
                              ? '今日'
                              : 'あと' + summary.days_to_exam + '日'
                    }}
                </p>
                <p class="text-xs font-bold text-gray-600 dark:text-gray-300">
                    受験予定日
                </p>
            </Link>
        </div>

        <AccuracyPanel :accuracy_by_unit="accuracy_by_unit" />
        <QuestPanel :quests="quests" />
        <section
            class="mb-4 rounded-lg border border-gray-100 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
        >
            <div class="mb-3 flex items-center justify-between">
                <div>
                    <h2 class="font-semibold text-gray-700 dark:text-gray-100">
                        12週間の学習記録
                    </h2>
                    <p class="text-xs text-gray-600 dark:text-gray-300">
                        色が濃いほど獲得XPが多くなります
                    </p>
                </div>
                <span class="text-xs font-bold text-gray-600 dark:text-gray-300"
                    >最長連続記録 {{ summary.longest_streak }}日 🔥</span
                >
            </div>
            <div
                class="grid grid-flow-col grid-rows-7 gap-1 overflow-x-auto pb-1"
            >
                <div
                    v-for="day in heatmap"
                    :key="day.date"
                    :class="['size-3 rounded-[3px]', heatLevel(day)]"
                    :title="`${day.date}: ${day.xp} XP`"
                />
            </div>
        </section>
    </div>
</template>
