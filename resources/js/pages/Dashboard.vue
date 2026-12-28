<script setup lang="ts">
import { Head, Link, usePage } from '@inertiajs/vue3';
import {
    ArrowUpRight,
    BookOpen,
    BriefcaseBusiness,
    ChevronRight,
    Trophy,
} from '@lucide/vue';
import { computed, onMounted, ref } from 'vue';
import NextStudy from '@/components/learning/NextStudy.vue';
import { base } from '@/components/payroll/types';
import type { ExerciseSummary } from '@/components/payroll/types';
import { findPayrollDraft } from '@/lib/payrollDraft';
import type { StudyPlan } from '@/types';

type Summary = StudyPlan & {
    today_xp: number;
    daily_goal: number;
    payroll_lab: boolean;
    readiness_label: string;
    readiness_detail: string;
    total_questions: number;
    seen_questions: number;
    mastered_questions: number;
    core_coverage_percent: number;
    core_question_count: number;
    core_seen_questions: number;
    core_mastered_questions: number;
    latest_mock_score: number | null;
    qualifying_mock_count: number;
    mock_average: number | null;
    daily_new_target: number;
    daily_new_label: string;
    new_completed_today: number;
};
const props = defineProps<{ summary: Summary; exercises: ExerciseSummary[] }>();
const userId = usePage().props.auth.user.id;
const mockPrimary = computed(() =>
    ['exam', 'mock'].includes(props.summary.kind),
);
const showCurriculum = computed(
    () => props.summary.payroll_lab && mockPrimary.value,
);
const draft = ref<ExerciseSummary>();
onMounted(() => {
    draft.value = findPayrollDraft(userId, props.exercises);
});
</script>
<template>
    <Head title="ホーム" />
    <div class="mx-auto max-w-4xl space-y-5">
        <NextStudy :plan="summary" />
        <nav aria-label="学び方を選ぶ" class="grid gap-3 sm:grid-cols-2">
            <Link
                :href="
                    draft
                        ? base + '/' + draft.id
                        : summary.payroll_lab
                          ? base
                          : '/learn'
                "
                class="study-card flex items-center gap-3 hover:border-teal-500"
            >
                <span class="rounded-xl bg-teal-50 p-3 text-teal-800"
                    ><BriefcaseBusiness
                        v-if="summary.payroll_lab"
                        class="size-5" /><BookOpen v-else class="size-5"
                /></span>
                <span class="flex-1"
                    ><strong>{{
                        draft
                            ? '入力の続きから'
                            : summary.payroll_lab
                              ? '給与実務トレーニング'
                              : '単元を選んで学ぶ'
                    }}</strong>
                    <span
                        class="mt-1 block text-sm text-slate-600 dark:text-slate-300"
                        >{{
                            draft?.title ??
                            (summary.payroll_lab
                                ? '給与明細から振込の確認まで'
                                : '基礎知識・計算・まとめ練習')
                        }}</span
                    ></span
                >
                <ChevronRight class="size-4"
            /></Link>
            <Link
                v-if="summary.payroll_lab || !mockPrimary"
                :href="showCurriculum ? '/learn' : '/mock-exams'"
                class="study-card flex items-center gap-3 hover:border-blue-500"
            >
                <span class="rounded-xl bg-blue-50 p-3 text-blue-800"
                    ><BookOpen v-if="showCurriculum" class="size-5" /><Trophy
                        v-else
                        class="size-5"
                /></span>
                <span class="flex-1"
                    ><strong>{{
                        showCurriculum ? '単元から学ぶ' : '2級の模擬試験'
                    }}</strong>
                    <span
                        class="mt-1 block text-sm text-slate-600 dark:text-slate-300"
                        >{{
                            showCurriculum
                                ? '苦手なテーマを選んで確認'
                                : '本番形式の40問・120分'
                        }}</span
                    ></span
                >
                <ChevronRight class="size-4"
            /></Link>
        </nav>
        <section class="study-card">
            <div class="flex items-center justify-between gap-3">
                <h2 class="font-semibold">2級の学習状況</h2>
                <Link
                    class="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-blue-700 dark:text-blue-300"
                    href="/my-page"
                    >成績と記録<ArrowUpRight class="size-4"
                /></Link>
            </div>
            <p class="text-sm text-slate-600 dark:text-slate-300">
                {{ summary.readiness_label }}　{{ summary.readiness_detail }}
            </p>
            <div class="mt-4 flex justify-between text-sm">
                <span
                    >重要問題 {{ summary.core_seen_questions }} /
                    {{ summary.core_question_count }}問</span
                ><b>{{ summary.core_coverage_percent }}%</b>
            </div>
            <div
                class="my-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
            >
                <div
                    class="h-full rounded-full bg-blue-600"
                    :style="{ width: summary.core_coverage_percent + '%' }"
                />
            </div>
            <div class="mt-4 flex justify-between gap-3 border-t pt-3 text-sm">
                <span>今日の目標</span
                ><strong
                    >{{ summary.today_xp }} /
                    {{ summary.daily_goal }} XP</strong
                >
            </div>
            <details
                class="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300"
            >
                <summary class="cursor-pointer py-2 font-semibold">
                    学習の内訳と合格の目安
                </summary>
                <p>
                    {{ summary.daily_new_label }}
                    <template v-if="summary.daily_new_target"
                        >{{ summary.new_completed_today }} /
                        {{ summary.daily_new_target }}問</template
                    >
                    ・ 習得した重要問題 {{ summary.core_mastered_questions }}問
                </p>
                <p>
                    全{{ summary.total_questions }}問のうち、{{
                        summary.seen_questions
                    }}問を学習し、{{
                        summary.mastered_questions
                    }}問を習得済みです。
                </p>
                <p>
                    最新の模試
                    {{
                        summary.latest_mock_score === null
                            ? '未受験'
                            : summary.latest_mock_score + '点'
                    }}
                    ・ 判定対象 {{ summary.qualifying_mock_count }} / 2回<span
                        v-if="summary.mock_average !== null"
                        >（平均{{ summary.mock_average }}点）</span
                    >
                </p>
                <p>
                    合格の目安には、異なる模試の初回120分の結果を使います。平均80点、各回70点以上を目指し、計算と分野別の弱点を復習しましょう。
                </p>
            </details>
        </section>
    </div>
</template>
