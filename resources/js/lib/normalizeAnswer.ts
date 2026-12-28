// Only strip correctly grouped thousands. A misplaced comma must not change the amount.
export function normalizeAnswer(value: string): string {
    const text = value.normalize('NFKC').trim();

    return /^\d{1,3}(?:,\d{3})+$/.test(text) ? text.replaceAll(',', '') : text;
}
