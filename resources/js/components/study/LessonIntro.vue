<script setup lang="ts">
import { Link } from '@inertiajs/vue3';
import { ArrowRight, CircleAlert, Target, X } from '@lucide/vue';
import Kyuchan from '@/components/Kyuchan.vue';
import LearningExample from '@/components/LearningExample.vue';
import type { LessonInfo, StudyInfo } from '@/types';

defineProps<{
    lesson: LessonInfo;
    study?: StudyInfo;
    count: number;
    guided: boolean;
}>();
const emit = defineEmits<{ begin: [] }>();
</script>
<template>
    <main class="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-5">
        <div class="mb-3 flex items-center justify-between">
            <Link
                href="/learn"
                class="rounded-full p-2 text-gray-400 hover:bg-white dark:hover:bg-gray-900"
                aria-label="学習一覧へ戻る"
            >
                <X class="size-5" />
            </Link>
            <span
                class="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-[#285ac8] dark:bg-blue-950"
            >
                {{ lesson.focus_label }}・{{ count }}問
            </span>
        </div>

        <section
            class="rounded-xl border border-blue-100 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900"
        >
            <div class="flex items-start gap-3">
                <Kyuchan mood="study" :size="88" />
                <div>
                    <p class="text-xs font-bold text-gray-400">
                        {{ lesson.unit_name }}
                    </p>
                    <h1
                        class="mt-1 text-xl font-semibold text-gray-800 dark:text-gray-100"
                    >
                        {{ lesson.name }}
                    </h1>
                    <p
                        class="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300"
                    >
                        {{ lesson.study_guide.why }}
                    </p>
                </div>
            </div>

            <div class="mt-5 rounded-lg bg-blue-50 p-4 dark:bg-blue-950/50">
                <p
                    class="flex items-center gap-2 text-xs font-bold text-[#285ac8]"
                >
                    <Target class="size-4" /> このレッスンで学ぶこと
                </p>
                <p
                    class="mt-2 text-sm font-semibold text-gray-700 dark:text-gray-200"
                >
                    {{ lesson.study_guide.goal }}
                </p>
            </div>

            <div v-if="!study || guided" class="mt-5">
                <h2
                    class="text-sm font-semibold text-gray-700 dark:text-gray-200"
                >
                    {{ study ? '考える順番' : '先に覚える3点' }}
                </h2>
                <ol class="mt-2 space-y-2">
                    <li
                        v-for="(point, pointIndex) in lesson.study_guide
                            .key_points"
                        :key="point"
                        class="flex gap-3 text-sm leading-6 text-gray-600 dark:text-gray-300"
                    >
                        <span
                            class="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950"
                        >
                            {{ pointIndex + 1 }}
                        </span>
                        {{ point }}
                    </li>
                </ol>
            </div>

            <div
                class="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/40"
                v-if="lesson.study_guide.common_traps.length"
            >
                <p
                    class="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-300"
                >
                    <CircleAlert class="size-4" /> 間違えやすいところ
                </p>
                <ul
                    class="mt-2 list-disc space-y-1 pl-5 text-xs leading-5 text-gray-600 dark:text-gray-300"
                >
                    <li
                        v-for="trap in lesson.study_guide.common_traps"
                        :key="trap"
                    >
                        {{ trap }}
                    </li>
                </ul>
            </div>

            <div
                v-if="guided && study?.slug === 'payslip'"
                class="my-4 rounded-xl border border-emerald-100 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/30"
            >
                <p
                    class="text-xs font-bold text-emerald-700 dark:text-emerald-300"
                >
                    まずは、この関係だけ
                </p>
                <dl class="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
                    <div>
                        <dt class="text-xs text-gray-500">支給</dt>
                        <dd class="mt-1 font-bold">300,000円</dd>
                    </div>
                    <div>
                        <dt class="text-xs text-gray-500">控除</dt>
                        <dd class="mt-1 font-bold">50,000円</dd>
                    </div>
                    <div>
                        <dt class="text-xs text-gray-500">差引支給</dt>
                        <dd
                            class="mt-1 font-bold text-emerald-700 dark:text-emerald-300"
                        >
                            250,000円
                        </dd>
                    </div>
                </dl>
                <p class="mt-3 text-center text-xs text-gray-500">
                    支給 − 控除 ＝ 手取り。勤怠の日数・時間は計算の材料です。
                </p>
            </div>
            <p
                v-if="guided && study?.memory_tip"
                class="my-4 rounded-lg bg-amber-50 p-3 text-sm leading-6 text-amber-800 dark:bg-amber-950 dark:text-amber-200"
            >
                {{ study.memory_tip }}
            </p>
            <LearningExample
                v-if="guided && study?.example"
                :example="study.example"
                class="mt-4"
            />
            <p
                v-if="study && !guided"
                class="mt-5 text-sm leading-6 text-gray-500"
            >
                今回は手助けを閉じて解きます。迷ったら「手助けを見る」で例に戻れます。資料集は自由に使えます。
            </p>
            <div
                v-if="lesson.study_guide.worked_example"
                class="mt-4 rounded-lg bg-blue-50 p-4 text-sm leading-7 text-gray-700 dark:bg-gray-800 dark:text-gray-200"
            >
                <p class="font-bold">例で確かめる</p>
                <p class="whitespace-pre-line">
                    {{ lesson.study_guide.worked_example }}
                </p>
            </div>
            <button
                class="mt-6 flex w-full items-center justify-center gap-2 rounded-md bg-[#2864f0] py-3 font-semibold text-white shadow-sm hover:bg-[#285ac8]"
                @click="emit('begin')"
            >
                {{
                    study
                        ? guided
                            ? '例を使って練習する'
                            : '自力で確かめる'
                        : 'このポイントを使って解く'
                }}
                <ArrowRight class="size-4" />
            </button>
        </section>
    </main>
</template>
