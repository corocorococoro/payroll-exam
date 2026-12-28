import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { patchJson } from '@/lib/api';

export function useMockAnswers(
    id: number,
    initial: Record<string, string>,
    canSave: () => boolean,
    onEnded: () => void,
) {
    const answers = reactive({ ...initial });
    const revision = ref(0);
    const savedRevision = ref(0);
    const dirty = computed(() => revision.value !== savedRevision.value);
    const saving = ref(false);
    const saveError = ref(false);
    const saveLabel = computed(() => {
        if (saving.value) {
            return '保存中';
        }

        if (saveError.value) {
            return '保存できませんでした';
        }

        if (dirty.value) {
            return '未保存';
        }

        return savedRevision.value || Object.keys(initial).length
            ? '保存済み'
            : '自動保存';
    });

    let pending: Promise<boolean> | null = null;
    let retry: ReturnType<typeof setInterval> | undefined;
    let debounce: ReturnType<typeof setTimeout> | undefined;
    let disposed = false;
    let controller: AbortController | undefined;
    function stopSaving() {
        clearTimeout(debounce);
        controller?.abort();
    }

    // PATCH は全解答の置換。送信中の変更は直前の応答後にまとめて保存する。
    async function flush() {
        saving.value = true;
        saveError.value = false;

        try {
            while (!disposed && dirty.value && canSave()) {
                const snapshot = revision.value;
                controller = new AbortController();
                const timeout = setTimeout(() => controller?.abort(), 12000);

                try {
                    const response = await patchJson<{ saved: boolean }>(
                        `/mock-attempts/${id}`,
                        { answers: { ...answers } },
                        controller.signal,
                    );

                    if (!response.saved) {
                        throw new Error();
                    }
                } finally {
                    clearTimeout(timeout);
                    controller = undefined;
                }

                savedRevision.value = snapshot;
            }

            return !dirty.value;
        } catch (error) {
            if (
                !disposed &&
                error instanceof Error &&
                [
                    '制限時間を過ぎたため、自動採点しました。',
                    'この模試は終了しています。',
                ].includes(error.message)
            ) {
                onEnded();
            } else {
                saveError.value = true;
            }

            return false;
        } finally {
            saving.value = false;
        }
    }

    function save(): Promise<boolean> {
        clearTimeout(debounce);

        if (pending) {
            return pending;
        }

        if (disposed || !dirty.value || !canSave()) {
            return Promise.resolve(!dirty.value);
        }

        pending = flush().finally(() => {
            pending = null;
        });

        return pending;
    }

    function update(questionId: number, value: string, delayed = false) {
        if (!canSave() || answers[questionId] === value) {
            return;
        }

        answers[questionId] = value;
        revision.value++;
        clearTimeout(debounce);

        if (delayed) {
            debounce = setTimeout(save, 400);
        } else {
            void save();
        }
    }

    function guardUnload(event: BeforeUnloadEvent) {
        if (dirty.value && canSave()) {
            event.preventDefault();
            event.returnValue = true;
        }
    }

    function saveWhenHidden() {
        if (document.hidden) {
            void save();
        }
    }

    onMounted(() => {
        retry = setInterval(save, 15000);
        window.addEventListener('online', save);
        window.addEventListener('beforeunload', guardUnload);
        document.addEventListener('visibilitychange', saveWhenHidden);
    });
    onBeforeUnmount(() => {
        disposed = true;
        stopSaving();
        clearInterval(retry);
        window.removeEventListener('online', save);
        window.removeEventListener('beforeunload', guardUnload);
        document.removeEventListener('visibilitychange', saveWhenHidden);
    });

    return { answers, update, save, dirty, saveError, saveLabel, stopSaving };
}
