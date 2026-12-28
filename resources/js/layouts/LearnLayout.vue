<script setup lang="ts">
import { Link, usePage } from '@inertiajs/vue3';
import {
    House,
    BookOpen,
    ClipboardCheck,
    RotateCcw,
    UserRound,
} from '@lucide/vue';
import { computed, watch } from 'vue';
import { useXpProgress } from '@/composables/useXpProgress';
import type { Stats } from '@/types';
const page = usePage();
const stats = computed(() => page.props.stats as Stats | null);

const { sync } = useXpProgress();
watch(stats, (value) => sync(value?.xp_progress), { immediate: true });

const tabs = [
    {
        href: '/dashboard',
        label: 'ホーム',
        icon: House,
        matches: ['/dashboard'],
    },
    { href: '/learn', label: '学ぶ', icon: BookOpen, matches: ['/learn'] },
    {
        href: '/review',
        label: '復習',
        icon: RotateCcw,
        matches: ['/review'],
    },
    {
        href: '/mock-exams',
        label: '模試',
        icon: ClipboardCheck,
        matches: ['/mock-exams', '/mock-attempts'],
    },
    {
        href: '/my-page',
        label: 'マイページ',
        icon: UserRound,
        matches: ['/my-page', '/settings', '/league'],
    },
];

const isActive = (matches: string[]) =>
    matches.some((path) => page.url.startsWith(path));
</script>

<template>
    <div
        class="learning-shell flex min-h-dvh flex-col bg-[#f7f8fb] dark:bg-gray-950"
    >
        <!-- ヘッダーと試験までの日数 -->
        <header
            class="sticky top-0 z-20 border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
        >
            <div
                class="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6"
            >
                <Link
                    href="/dashboard"
                    class="flex items-center gap-2 text-lg font-semibold text-[#2864f0]"
                    ><span
                        class="flex size-8 items-center justify-center rounded-sm bg-[#2864f0] text-sm font-bold text-white"
                        >給</span
                    ><span>きゅーよ！</span></Link
                >

                <span
                    v-if="
                        stats &&
                        !page.url.startsWith('/my-page') &&
                        stats.days_to_exam !== null &&
                        stats.days_to_exam >= 0
                    "
                    class="shrink-0 rounded-full bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 dark:bg-rose-950 dark:text-rose-200 dark:text-rose-300"
                    title="試験日まで"
                >
                    試験まで {{ stats.days_to_exam }}日
                </span>
            </div>
            <nav
                class="mx-auto hidden max-w-6xl items-end gap-1 px-4 sm:px-6 md:flex"
                aria-label="メインナビゲーション"
            >
                <Link
                    v-for="tab in tabs"
                    :key="`desktop-${tab.href}`"
                    :href="tab.href"
                    :aria-current="isActive(tab.matches) ? 'page' : undefined"
                    class="flex items-center gap-2 border-b-4 px-5 py-3 text-sm font-semibold transition-colors"
                    :class="
                        isActive(tab.matches)
                            ? 'border-[#2864f0] text-[#285ac8]'
                            : 'border-transparent text-gray-700 hover:border-gray-200 hover:text-[#285ac8] dark:text-gray-300'
                    "
                >
                    <component :is="tab.icon" class="size-5" />
                    {{ tab.label }}
                </Link>
            </nav>
        </header>

        <main
            class="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 sm:px-6 md:pb-10"
        >
            <slot />
        </main>

        <!-- ボトムタブナビ（モバイルファースト） -->
        <nav
            aria-label="メインナビゲーション"
            class="fixed inset-x-0 bottom-0 z-20 border-t border-gray-200 bg-white/95 backdrop-blur md:hidden dark:border-gray-800 dark:bg-gray-900/95"
            style="padding-bottom: env(safe-area-inset-bottom)"
        >
            <div class="mx-auto flex max-w-3xl items-stretch justify-around">
                <Link
                    v-for="tab in tabs"
                    :key="tab.href"
                    :href="tab.href"
                    :aria-current="isActive(tab.matches) ? 'page' : undefined"
                    class="flex min-h-14 flex-1 flex-col items-center justify-center gap-1 py-2 text-[11px] font-bold transition-colors"
                    :class="
                        isActive(tab.matches)
                            ? 'text-[#285ac8]'
                            : 'text-gray-500 hover:text-[#285ac8]'
                    "
                >
                    <component :is="tab.icon" class="size-5" />
                    {{ tab.label }}
                </Link>
            </div>
        </nav>
    </div>
</template>
