<script setup lang="ts">
import { Head, Link } from '@inertiajs/vue3';
import {
    ArrowRight,
    BriefcaseBusiness,
    CheckCircle2,
    ChevronRight,
} from '@lucide/vue';
import { computed, ref } from 'vue';
import NextStudy from '@/components/learning/NextStudy.vue';
import type {
    LearningCurriculum,
    DrillUnit,
    StudyPlan,
    CurriculumModule,
} from '@/types';

const props = defineProps<{
    course: { name: string };
    units: DrillUnit[];
    curriculum: LearningCurriculum;
    plan: StudyPlan;
    payrollLab: boolean;
    drillLimit: number;
}>();
const filters = ['すべて', '基礎知識', '計算練習'] as const;
const filter = ref<(typeof filters)[number]>('すべて');
const sections = computed(() =>
    props.curriculum.sections
        .map((section) => ({
            ...section,
            modules: props.curriculum.modules.filter(
                (m) =>
                    m.section === section.slug &&
                    (filter.value === 'すべて' ||
                        (filter.value === '計算練習') ===
                            (m.method === 'calculate')),
            ),
        }))
        .filter((section) => section.modules.length),
);
function status(m: CurriculumModule) {
    if (!m.available) {
        return '教材の確認中';
    }

    if (m.due) {
        return '今日の復習';
    }

    if (m.needs_support) {
        return '例題で復習';
    }

    if (m.retained) {
        return '後日も正解';
    }

    if (m.passed) {
        return '自力で確認済み';
    }

    return m.phase === 'guided' ? '例題で練習' : '自力で確認';
}
</script>
<template>
    <Head title="学ぶ" />
    <div class="mx-auto max-w-4xl space-y-5">
        <header>
            <p class="text-sm font-semibold text-blue-700 dark:text-blue-300">
                {{ course.name }}
            </p>
            <div class="mt-1 flex flex-wrap items-center justify-between gap-2">
                <h1 class="text-2xl font-bold">学ぶ</h1>
                <span class="text-sm text-slate-600 dark:text-slate-300"
                    >自力で確認 {{ curriculum.passed_count }} /
                    {{ curriculum.module_count }}単元 ・ 定着
                    {{ curriculum.retained_count }}</span
                >
            </div>
        </header>
        <NextStudy v-if="plan.kind !== 'waiting'" :plan="plan" compact />
        <p
            v-if="curriculum.unavailable_count || !curriculum.module_count"
            class="rounded-xl bg-amber-50 p-4 text-sm text-amber-900"
            role="status"
        >
            {{
                curriculum.module_count
                    ? '確認中の単元は一時的に利用できません。'
                    : '現在、公開できる単元を確認しています。'
            }}
        </p>
        <Link
            v-if="payrollLab"
            href="/learn/payroll"
            class="study-card flex items-center gap-3 border-teal-200 hover:border-teal-500"
        >
            <BriefcaseBusiness
                class="size-6 shrink-0 text-teal-700 dark:text-teal-300"
            />
            <span class="flex-1"
                ><strong>給与実務トレーニング</strong
                ><span
                    class="mt-1 block text-sm text-slate-600 dark:text-slate-300"
                    >16章の基本と、資料を使った月次締めの演習</span
                ></span
            >
            <ArrowRight class="size-4" />
        </Link>
        <nav
            v-if="
                (curriculum.review &&
                    plan.next_action_href !== curriculum.review.href) ||
                (curriculum.next &&
                    plan.next_action_href !== curriculum.next.href)
            "
            class="space-y-1"
            aria-label="ほかの学習候補"
        >
            <Link
                v-if="
                    curriculum.review &&
                    plan.next_action_href !== curriculum.review.href
                "
                :href="curriculum.review.href"
                class="flex min-h-11 items-center gap-2 text-sm font-semibold text-blue-700 dark:text-blue-200"
                >単元の復習 ・ {{ curriculum.review.name }}
                <ChevronRight class="size-4"
            /></Link>
            <Link
                v-if="
                    curriculum.next &&
                    plan.next_action_href !== curriculum.next.href
                "
                :href="curriculum.next.href"
                class="flex min-h-11 items-center gap-2 text-sm font-semibold text-blue-700 dark:text-blue-200"
                >次の単元 ・ {{ curriculum.next.name }}
                <ChevronRight class="size-4"
            /></Link>
        </nav>
        <div v-if="curriculum.module_count">
            <h2 class="mb-3 text-lg font-bold">単元から選ぶ</h2>
            <div
                role="group"
                aria-label="単元の絞り込み"
                class="mb-4 grid grid-cols-3 gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800"
            >
                <button
                    v-for="item in filters"
                    :key="item"
                    type="button"
                    :aria-pressed="filter === item"
                    @click="filter = item"
                    class="min-h-11 rounded-lg text-sm font-semibold"
                    :class="
                        filter === item
                            ? 'bg-white text-blue-800 shadow-sm dark:bg-slate-700 dark:text-blue-200'
                            : 'text-slate-600 hover:text-blue-800 dark:text-slate-300'
                    "
                >
                    {{ item }}
                </button>
            </div>
            <p v-if="!sections.length" role="status">
                該当する単元はありません。
            </p>
            <details
                v-for="(section, i) in sections"
                :key="filter + section.slug"
                :open="
                    filter !== 'すべて' ||
                    section.slug ===
                        (curriculum.review ?? curriculum.next)?.section ||
                    (!curriculum.next && !curriculum.review && i === 0)
                "
                class="mb-3 overflow-hidden rounded-2xl border bg-white dark:border-slate-800 dark:bg-slate-900"
            >
                <summary class="cursor-pointer p-4 font-semibold">
                    {{ section.name }}
                    <span class="ml-1 text-xs text-blue-700 dark:text-blue-300"
                        >{{ section.modules.length }}単元</span
                    >
                </summary>
                <ul
                    class="divide-y border-t dark:divide-slate-800 dark:border-slate-800"
                >
                    <li v-for="m in section.modules" :key="m.id">
                        <component
                            :is="m.available ? Link : 'div'"
                            :href="m.available ? m.href : undefined"
                            :aria-disabled="!m.available || undefined"
                            class="flex items-center gap-3 p-4"
                            :class="
                                m.available
                                    ? 'hover:bg-blue-50 dark:hover:bg-slate-800'
                                    : 'opacity-70'
                            "
                        >
                            <CheckCircle2
                                v-if="m.passed"
                                class="size-5 shrink-0 text-emerald-600" />
                            <span class="flex-1"
                                ><strong class="text-sm">{{ m.name }}</strong>
                                <span
                                    class="mt-1 block text-xs leading-5 text-slate-600 dark:text-slate-300"
                                    >{{ status(m) }}
                                    <template v-if="m.available"
                                        >・ 最大{{
                                            m.session_question_count
                                        }}問</template
                                    ></span
                                >
                                <span
                                    v-if="
                                        m.available &&
                                        m.prerequisite_names.length &&
                                        !m.passed
                                    "
                                    class="block text-xs leading-5 text-slate-600 dark:text-slate-300"
                                    >先に「{{
                                        m.prerequisite_names[0]
                                    }}」がおすすめ</span
                                ></span
                            >
                            <ChevronRight
                                v-if="m.available"
                                class="size-4 shrink-0"
                        /></component>
                    </li>
                </ul>
            </details>
        </div>
        <details class="study-card">
            <summary class="cursor-pointer font-semibold">
                分野別まとめ練習
                <span class="text-sm text-slate-600 dark:text-slate-300"
                    >・ 最大{{ drillLimit }}問</span
                >
            </summary>
            <p class="mt-2 text-sm leading-6">
                分野を選び、続けて解いてみましょう。単元の自力確認は上の一覧から進められます。
            </p>
            <section v-for="unit in units" :key="unit.id" class="mt-4">
                <h3
                    class="text-sm font-semibold text-slate-600 dark:text-slate-300"
                >
                    {{ unit.name }}
                </h3>
                <Link
                    v-for="lesson in unit.lessons.filter(
                        (l) => l.question_count,
                    )"
                    :key="lesson.id"
                    :href="'/lessons/' + lesson.id"
                    class="flex min-h-11 items-center justify-between border-b py-2 text-sm font-semibold text-blue-700 dark:text-blue-200"
                    >{{ lesson.name }}<ChevronRight class="size-4 shrink-0"
                /></Link>
            </section>
        </details>
    </div>
</template>
