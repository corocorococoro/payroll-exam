<script setup lang="ts">
import { ref } from 'vue';

const calcExpression = ref('');
const calcResult = ref<string | null>(null);

function calculate() {
    const match = calcExpression.value
        .normalize('NFKC')
        .replace(/[\s,]/g, '')
        .replace('×', '*')
        .replace('÷', '/')
        .match(/^(-?\d+(?:\.\d+)?)([+\-*/])(-?\d+(?:\.\d+)?)$/);

    if (!match) {
        calcResult.value = '式を確認してください';

        return;
    }

    const left = Number(match[1]);
    const right = Number(match[3]);
    const op = match[2];
    const value =
        op === '+'
            ? left + right
            : op === '-'
              ? left - right
              : op === '*'
                ? left * right
                : right === 0
                  ? NaN
                  : left / right;
    calcResult.value = Number.isFinite(value)
        ? value.toLocaleString('ja-JP', { maximumFractionDigits: 4 })
        : '計算できません';
}
</script>

<template>
    <div
        class="mt-3 rounded-md border border-amber-100 bg-white p-3 dark:border-gray-800 dark:bg-gray-900"
    >
        <div class="flex gap-2">
            <input
                v-model="calcExpression"
                aria-label="計算式"
                @input="calcResult = null"
                placeholder="例: 320000*0.0915"
                class="min-w-0 flex-1 rounded-xl border px-3 py-2 font-mono"
                @keydown.enter="calculate"
            /><button
                class="rounded-xl bg-amber-400 px-4 font-bold text-white"
                aria-label="計算する"
                @click="calculate"
            >
                =
            </button>
        </div>
        <p
            v-if="calcResult"
            role="status"
            class="mt-2 text-right text-lg font-semibold text-amber-600"
        >
            {{ calcResult }}
        </p>
    </div>
</template>
