<script setup lang="ts">
import { Head, Link, usePage } from '@inertiajs/vue3';
import { ChevronLeft } from '@lucide/vue';
import PayrollExercise from '@/components/payroll/PayrollExercise.vue';
import PayrollOverview from '@/components/payroll/PayrollOverview.vue';
import { base } from '@/components/payroll/types';
import type {
    ActiveExercise,
    ExerciseSummary,
} from '@/components/payroll/types';

defineProps<{ exercises: ExerciseSummary[]; active: ActiveExercise | null }>();
const userId = usePage().props.auth.user.id;
</script>
<template>
    <Head :title="active?.title ?? '給与実務トレーニング'" />
    <div class="mx-auto max-w-4xl text-slate-800 dark:text-slate-100">
        <Link
            :href="active ? base : '/learn'"
            class="mb-5 inline-flex items-center gap-1 text-sm font-semibold text-blue-700 dark:text-blue-300"
            ><ChevronLeft class="size-4" />{{
                active ? 'トレーニング一覧' : '学習に戻る'
            }}</Link
        >
        <p
            class="mb-1 text-xs font-bold tracking-wide text-teal-700 dark:text-teal-300"
        >
            {{
                active?.track === 'practice'
                    ? '実務演習'
                    : '給与実務トレーニング'
            }}
            ・ 試作版
        </p>

        <PayrollExercise
            v-if="active"
            :key="active.revision"
            :active="active"
            :exercises="exercises"
            :user-id="userId"
        />
        <PayrollOverview v-else :exercises="exercises" :user-id="userId" />
    </div>
</template>
