<script setup lang="ts">
import { computed } from 'vue';
type UnitAccuracy = {
    slug: string;
    name: string;
    icon: string;
    color: string;
    attempts: number;
    correct: number;
    accuracy: number;
};

const props = defineProps<{ accuracy_by_unit: UnitAccuracy[] }>();
const radarPoints = computed(() => {
    const center = 100;
    const radius = 72;

    return props.accuracy_by_unit
        .map((unit, index) => {
            const angle =
                -Math.PI / 2 +
                (index * Math.PI * 2) / props.accuracy_by_unit.length;
            const distance = radius * (unit.accuracy / 100);

            return `${center + Math.cos(angle) * distance},${center + Math.sin(angle) * distance}`;
        })
        .join(' ');
});

const radarAxes = computed(() =>
    props.accuracy_by_unit.map((unit, index) => {
        const angle =
            -Math.PI / 2 +
            (index * Math.PI * 2) / props.accuracy_by_unit.length;

        return {
            ...unit,
            x: 100 + Math.cos(angle) * 72,
            y: 100 + Math.sin(angle) * 72,
            labelX: 100 + Math.cos(angle) * 92,
            labelY: 100 + Math.sin(angle) * 92,
        };
    }),
);
</script>
<template>
    <section
        class="mb-4 grid gap-4 rounded-lg border border-gray-100 bg-white p-4 sm:grid-cols-[220px_1fr] dark:border-gray-800 dark:bg-gray-900"
    >
        <div>
            <h2 class="font-semibold text-gray-700 dark:text-gray-100">
                分野別正答率
            </h2>
            <p
                v-if="!accuracy_by_unit.some((unit) => unit.attempts)"
                class="mt-2 text-sm text-slate-600 dark:text-slate-300"
            >
                自力で解いた問題の最新の結果を、分野ごとに表示します。
            </p>
            <svg
                v-else
                viewBox="0 0 200 200"
                class="mx-auto w-full max-w-[220px] overflow-visible"
                role="img"
                aria-label="分野別正答率のグラフ"
            >
                <circle
                    cx="100"
                    cy="100"
                    r="72"
                    fill="#f8fafc"
                    stroke="#e7e5e4"
                />
                <circle cx="100" cy="100" r="36" fill="none" stroke="#e7e5e4" />
                <line
                    v-for="axis in radarAxes"
                    :key="axis.slug"
                    x1="100"
                    y1="100"
                    :x2="axis.x"
                    :y2="axis.y"
                    stroke="#d6d3d1"
                />
                <polygon
                    v-if="radarPoints"
                    :points="radarPoints"
                    fill="#38bdf8"
                    fill-opacity="0.28"
                    stroke="#0ea5e9"
                    stroke-width="2"
                />
                <text
                    v-for="axis in radarAxes"
                    :key="`${axis.slug}-label`"
                    :x="axis.labelX"
                    :y="axis.labelY"
                    text-anchor="middle"
                    dominant-baseline="middle"
                    class="fill-gray-500 text-xs font-bold"
                >
                    {{ axis.icon }}
                </text>
            </svg>
        </div>
        <div class="flex flex-col justify-center gap-2">
            <div
                v-for="unit in accuracy_by_unit"
                :key="unit.slug"
                class="grid grid-cols-[1fr_3rem] items-center gap-2 text-xs"
            >
                <div>
                    <div class="mb-1 flex justify-between">
                        <span class="font-bold text-gray-600 dark:text-gray-300"
                            >{{ unit.icon }} {{ unit.name }}</span
                        ><span class="text-gray-600 dark:text-gray-300"
                            >{{ unit.attempts }}問</span
                        >
                    </div>
                    <div
                        class="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"
                    >
                        <div
                            class="h-full rounded-full bg-sky-400"
                            :style="{ width: `${unit.accuracy}%` }"
                        />
                    </div>
                </div>
                <span class="text-right font-semibold text-sky-500">{{
                    unit.attempts ? unit.accuracy + '%' : '未回答'
                }}</span>
            </div>
        </div>
    </section>
</template>
