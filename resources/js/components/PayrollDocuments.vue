<script setup lang="ts">
defineProps<{
    sheets: { title: string; headers: string[]; rows: string[][] }[];
}>();
</script>
<template>
    <section
        v-for="sheet in sheets"
        :key="sheet.title"
        class="overflow-x-auto rounded-xl border border-teal-100 bg-white dark:border-teal-900 dark:bg-slate-900"
    >
        <table class="w-full text-left text-sm leading-6 tabular-nums">
            <caption
                class="bg-teal-50 px-4 py-3 text-left font-bold text-teal-900 dark:bg-teal-950 dark:text-teal-100"
            >
                {{
                    sheet.title
                }}
            </caption>
            <thead>
                <tr>
                    <th
                        v-for="(col, c) in sheet.headers"
                        :key="c"
                        scope="col"
                        class="px-3 py-2 whitespace-nowrap"
                    >
                        {{ col }}
                    </th>
                </tr>
            </thead>
            <tbody>
                <tr
                    v-for="(row, r) in sheet.rows"
                    :key="r"
                    class="border-t border-slate-100 dark:border-slate-800"
                >
                    <td
                        v-for="(cell, c) in row"
                        :key="c"
                        class="min-w-24 px-3 py-2 align-top whitespace-pre-line"
                    >
                        {{ cell }}
                    </td>
                </tr>
            </tbody>
        </table>
    </section>
</template>
