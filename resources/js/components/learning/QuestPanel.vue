<script setup lang="ts">
import { Link } from '@inertiajs/vue3';
import { Swords, Target } from '@lucide/vue';
type Quest = {
    type: string;
    label: string;
    target: number;
    progress: number;
    completed: boolean;
    xp_reward: number;
};
defineProps<{ quests: Quest[] }>();
</script>
<template>
    <section
        class="mb-4 rounded-lg border border-amber-100 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
    >
        <div class="mb-3 flex items-center justify-between">
            <h2
                class="flex items-center gap-2 font-semibold text-gray-700 dark:text-gray-100"
            >
                <Target class="size-5 text-amber-500" />今日のクエスト
            </h2>
            <Link
                href="/league"
                class="flex items-center gap-1 text-xs font-bold text-[#285ac8]"
                ><Swords class="size-4" />成長・ごほうび</Link
            >
        </div>
        <div class="space-y-3">
            <div
                v-for="quest in quests"
                :key="quest.type"
                class="flex items-center gap-3"
            >
                <span
                    :class="[
                        'flex size-8 items-center justify-center rounded-full text-sm',
                        quest.completed ? 'bg-emerald-100' : 'bg-amber-100',
                    ]"
                    >{{ quest.completed ? '✓' : '🎯' }}</span
                >
                <div class="min-w-0 flex-1">
                    <div class="mb-1 flex justify-between text-xs">
                        <span
                            class="font-bold text-gray-600 dark:text-gray-300"
                            >{{ quest.label }}</span
                        ><span class="text-gray-600 dark:text-gray-300"
                            >{{ quest.progress }}/{{ quest.target }}</span
                        >
                    </div>
                    <div
                        class="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"
                    >
                        <div
                            :class="[
                                'h-full rounded-full',
                                quest.completed
                                    ? 'bg-emerald-400'
                                    : 'bg-amber-400',
                            ]"
                            :style="{
                                width: `${Math.min(100, (quest.progress / quest.target) * 100)}%`,
                            }"
                        />
                    </div>
                </div>
                <span class="text-xs font-bold text-amber-500"
                    >+{{ quest.xp_reward }} XP</span
                >
            </div>
        </div>
    </section>
</template>
