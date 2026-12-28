<script setup lang="ts">
import { Link } from '@inertiajs/vue3';
import { ArrowRight, CheckCircle2 } from '@lucide/vue';
import { computed, onMounted, ref } from 'vue';
import Kyuchan from '@/components/Kyuchan.vue';
import { readPayrollDraft } from '@/lib/payrollDraft';
import { base } from './types';
import type { ExerciseSummary } from './types';

const props = defineProps<{ exercises: ExerciseSummary[]; userId: number }>();
const drafts = ref<Record<string, number>>({});
const storageFailed = ref(false);
onMounted(() => {
    for (const item of props.exercises) {
        const draft = readPayrollDraft(props.userId, item, () => {
            storageFailed.value = true;
        });

        if (draft) {
            drafts.value[item.id] = draft.filter((v) => v.trim()).length;
        }
    }
});
const resume = computed(
    () =>
        props.exercises.find((item) => drafts.value[item.id]) ??
        props.exercises.find((item) => !item.passed),
);
const groups = computed(() =>
    [
        {
            track: 'path',
            title: '給与計算の基本',
            description:
                '16章で仕事の流れをつかみます。各章の関連レッスンで苦手なところを復習できます。',
        },
        {
            track: 'practice',
            title: '株式会社きゅーよの月次締め',
            description:
                '前月の答えを翌月の資料で使う練習です。上から順に進め、ケースごとに全問正解を目指しましょう。',
        },
    ].map((group) => ({
        ...group,
        items: props.exercises.filter((item) => item.track === group.track),
    })),
);
</script>
<template>
    <h1 class="text-2xl font-bold tracking-tight">給与計算から月次締めまで</h1>
    <div
        class="my-4 flex items-center justify-between gap-3 rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50 to-white p-5 dark:border-teal-900 dark:from-teal-950 dark:to-gray-900"
    >
        <div v-if="resume">
            <p class="text-sm font-bold text-teal-800 dark:text-teal-200">
                {{ drafts[resume.id] ? '入力の続きから' : '次の練習' }}
                ・
                <template v-if="drafts[resume.id]"
                    >{{ drafts[resume.id] }} / </template
                >{{ resume.count }}問
            </p>
            <h2 class="my-2 text-lg font-bold">{{ resume.title }}</h2>
            <Link
                :href="base + '/' + resume.id"
                class="inline-flex min-h-11 items-center gap-2 rounded-xl bg-teal-800 px-5 font-bold text-white"
                >{{ drafts[resume.id] ? '再開する' : '練習を始める'
                }}<ArrowRight class="size-4"
            /></Link>
        </div>
        <div v-else>
            <h2 class="text-lg font-bold">全16章と月次締めを完了しました</h2>
            <p class="mt-1 text-sm">
                次は模試で、初めて見る問題を解いてみましょう。
            </p>
        </div>
        <Kyuchan mood="point" :size="87" />
    </div>
    <p
        v-if="storageFailed"
        role="status"
        class="text-sm text-orange-800 dark:text-orange-300"
    >
        このブラウザでは入力途中の保存ができません。
    </p>
    <nav
        class="my-5 flex flex-wrap items-center gap-2 text-sm font-semibold text-teal-800 dark:text-teal-200"
    >
        <a
            href="#practice"
            class="rounded-full bg-teal-50 px-4 py-2 dark:bg-teal-950"
            >月次締めの演習へ ↓</a
        >
        <Link
            href="/mock-exams"
            class="rounded-full bg-blue-50 px-4 py-2 text-blue-800 dark:bg-blue-950 dark:text-blue-200"
            >2級模試へ →</Link
        >
    </nav>
    <p class="mb-4 text-sm text-slate-600 dark:text-slate-300">
        全問正解で完了。ここでの練習は模試の判定やXPに影響しません。
    </p>
    <section
        :id="group.track"
        v-for="(group, g) in groups"
        :key="group.track"
        class="mb-8 scroll-mt-36"
    >
        <div class="mb-2 flex items-center justify-between gap-3">
            <h2 class="text-lg font-bold">{{ group.title }}</h2>
            <span
                class="shrink-0 text-sm font-bold text-teal-700 tabular-nums dark:text-teal-300"
                >{{ group.items.filter((item) => item.passed).length }} /
                {{ group.items.length }} 完了</span
            >
        </div>
        <p class="mb-4 text-sm leading-6 text-slate-600 dark:text-slate-300">
            {{ group.description }}
        </p>
        <p
            v-if="
                group.track === 'practice' &&
                group.items.every((item) => item.passed)
            "
            class="mb-3 font-bold text-emerald-700 dark:text-emerald-300"
        >
            月次締めの全ケースを完了しました。
        </p>
        <div class="grid gap-2 sm:grid-cols-2">
            <Link
                v-for="(item, i) in group.items"
                :key="item.id"
                :href="base + '/' + item.id"
                class="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-900"
            >
                <CheckCircle2
                    v-if="item.passed"
                    class="size-7 shrink-0 text-emerald-600"
                    aria-label="完了"
                />
                <span
                    v-else
                    class="grid size-8 shrink-0 place-content-center rounded-lg text-sm font-bold"
                    :class="
                        g
                            ? 'bg-teal-50 text-teal-800'
                            : 'bg-blue-50 text-blue-800'
                    "
                    >{{ String(i + 1).padStart(2, '0') }}</span
                >
                <span class="flex-1 text-sm font-bold"
                    >{{ item.title
                    }}<span
                        class="mt-1 block text-xs font-normal text-slate-500 dark:text-slate-400"
                        >{{ item.count }}問{{
                            drafts[item.id]
                                ? ' ・ 入力途中 ' +
                                  drafts[item.id] +
                                  ' / ' +
                                  item.count
                                : item.passed
                                  ? ' ・ 再挑戦'
                                  : ''
                        }}</span
                    ></span
                ><ArrowRight class="size-4 shrink-0" />
            </Link>
        </div>
    </section>
    <Link
        href="/mock-exams"
        class="flex items-center justify-between rounded-xl bg-blue-700 p-4 font-bold text-white"
        >2級の模擬試験に挑戦する<ArrowRight class="size-5"
    /></Link>
</template>
