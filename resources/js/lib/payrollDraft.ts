type DraftIdentity = { id: string; revision: string };
type DraftItem = DraftIdentity & { count: number };

function key(userId: number, item: DraftIdentity): string {
    return `payroll:${userId}:${item.id}:${item.revision}`;
}

export function readPayrollDraft(
    userId: number,
    item: DraftItem,
    onUnavailable?: () => void,
): string[] | null {
    if (typeof window === 'undefined') {
        return null;
    }

    let raw: string | null;

    try {
        raw = window.sessionStorage.getItem(key(userId, item));
    } catch {
        onUnavailable?.();

        return null;
    }

    if (!raw) {
        return null;
    }

    try {
        const draft: unknown = JSON.parse(raw);

        return Array.isArray(draft) &&
            draft.length === item.count &&
            draft.every((v) => typeof v === 'string') &&
            draft.some((v) => v.trim())
            ? draft
            : null;
    } catch {
        // Corrupt data for one exercise should not hide other usable drafts.
        return null;
    }
}

export function findPayrollDraft<T extends DraftItem>(
    userId: number,
    items: T[],
): T | undefined {
    return items.find((item) => readPayrollDraft(userId, item) !== null);
}

export function writePayrollDraft(
    userId: number,
    item: DraftIdentity,
    answers: string[],
): boolean {
    try {
        if (answers.some((v) => v.trim())) {
            window.sessionStorage.setItem(
                key(userId, item),
                JSON.stringify(answers),
            );
        } else {
            window.sessionStorage.removeItem(key(userId, item));
        }

        return true;
    } catch {
        return false;
    }
}
