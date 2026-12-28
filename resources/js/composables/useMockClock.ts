import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

export function useMockClock(seconds: number) {
    const remaining = ref(Math.max(0, seconds));
    const formattedTime = computed(() => {
        const total = remaining.value;

        return [
            Math.floor(total / 3600),
            Math.floor(total / 60) % 60,
            total % 60,
        ]
            .map((part) => String(part).padStart(2, '0'))
            .join(':');
    });
    const deadline = Date.now() + seconds * 1000;
    let timer: ReturnType<typeof setInterval> | undefined;

    function refresh() {
        remaining.value = Math.max(
            0,
            Math.min(
                remaining.value,
                Math.ceil((deadline - Date.now()) / 1000),
            ),
        );

        if (!remaining.value) {
            clearInterval(timer);
        }

        return remaining.value;
    }

    onMounted(() => {
        timer = setInterval(refresh, 1000);
        document.addEventListener('visibilitychange', refresh);
        window.addEventListener('pageshow', refresh);
        refresh();
    });
    onBeforeUnmount(() => {
        clearInterval(timer);
        document.removeEventListener('visibilitychange', refresh);
        window.removeEventListener('pageshow', refresh);
    });

    return { remaining, formattedTime, refresh };
}
