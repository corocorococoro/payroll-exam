import { computed, onMounted, ref, watch } from 'vue';
import type { ActiveExercise, Grade } from '@/components/payroll/types';
import { base } from '@/components/payroll/types';
import { postJson } from '@/lib/api';
import { normalizeAnswer } from '@/lib/normalizeAnswer';
import { readPayrollDraft, writePayrollDraft } from '@/lib/payrollDraft';

export function usePayrollExercise(userId: number, item: ActiveExercise) {
    const answers = ref(item.tasks.map(() => ''));
    const restored = ref(false);
    const storageFailed = ref(false);
    const firstBlank = computed(() =>
        answers.value.findIndex((v) => !v.trim()),
    );
    const filled = computed(() => answers.value.filter((v) => v.trim()).length);
    const busy = ref(false);
    const grade = ref<Grade | null>(null);
    const error = ref('');
    const invalidIndex = ref(-1);
    const outdated = ref(false);

    onMounted(() => {
        const draft = readPayrollDraft(
            userId,
            { ...item, count: item.tasks.length },
            () => {
                storageFailed.value = true;
            },
        );

        if (draft) {
            answers.value = draft.map((v, i) => {
                const options = item.tasks[i].options;

                return options && !options.includes(v) ? '' : v;
            });
            restored.value = true;
        }
    });

    watch(
        answers,
        () => {
            if (!outdated.value) {
                error.value = '';
                invalidIndex.value = -1;
            }

            storageFailed.value = !writePayrollDraft(
                userId,
                item,
                answers.value,
            );
        },
        { deep: true },
    );

    async function submit() {
        if (busy.value || grade.value || outdated.value) {
            return;
        }

        error.value = '';
        const values = item.tasks.map((task, i) =>
            task.options ? answers.value[i] : normalizeAnswer(answers.value[i]),
        );
        invalidIndex.value = item.tasks.findIndex((task, i) =>
            task.options
                ? !task.options.includes(values[i])
                : !/^\d{1,12}$/.test(values[i]),
        );

        if (invalidIndex.value !== -1) {
            error.value = answers.value[invalidIndex.value].trim()
                ? '12桁以内の整数で入力してください。例 12,500'
                : 'この問題に解答してください。';

            return;
        }

        busy.value = true;

        try {
            grade.value = await postJson<Grade>(base + '/' + item.id, {
                revision: item.revision,
                answers: values,
            });

            if (grade.value.passed) {
                storageFailed.value = !writePayrollDraft(userId, item, []);
            }

            restored.value = false;
        } catch (e) {
            if (e instanceof Error && e.message.includes('教材が更新')) {
                outdated.value = true;
                error.value = e.message;
            } else {
                error.value =
                    '採点できませんでした。入力は残っています。通信を確認してもう一度採点してください。';
            }
        } finally {
            busy.value = false;
        }
    }

    function retry() {
        const previous = grade.value;

        if (!previous) {
            return;
        }

        answers.value = answers.value.map((v, i) =>
            previous.passed || !previous.results[i].correct ? '' : v,
        );
        grade.value = null;
        restored.value = false;
    }

    return {
        answers,
        restored,
        storageFailed,
        firstBlank,
        filled,
        busy,
        grade,
        error,
        invalidIndex,
        outdated,
        submit,
        retry,
    };
}
