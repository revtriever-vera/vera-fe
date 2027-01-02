import type { TFunction } from 'i18next';

type ReasonKey =
    | 'spending.partial.reasons.incomplete_month'
    | 'spending.partial.reasons.missing_card_statement'
    | 'spending.partial.reasons.card_total_mismatch'
    | 'spending.partial.reasons.ambiguous_card_payment'
    | 'spending.partial.reasons.unverified_inflows'
    | 'spending.partial.reasons.unknown';

const REASON_KEYS: Readonly<Record<string, ReasonKey>> = {
    incomplete_month: 'spending.partial.reasons.incomplete_month',
    missing_card_statement: 'spending.partial.reasons.missing_card_statement',
    card_total_mismatch: 'spending.partial.reasons.card_total_mismatch',
    ambiguous_card_payment: 'spending.partial.reasons.ambiguous_card_payment',
    unverified_inflows: 'spending.partial.reasons.unverified_inflows'
};

const REVIEW_ONLY_REASONS: ReadonlySet<string> = new Set(['unverified_inflows']);

export function partialNeedsFile(reasons: readonly string[]): boolean {
    if (reasons.length === 0) {
        return true;
    }
    return reasons.some((reason: string): boolean => !REVIEW_ONLY_REASONS.has(reason));
}

export function surplusReasonText(t: TFunction<'newVera'>, reason: string): string {
    const key: ReasonKey = REASON_KEYS[reason] ?? 'spending.partial.reasons.unknown';
    return t(key);
}

export function surplusReasonMessages(t: TFunction<'newVera'>, reasons: readonly string[]): readonly string[] {
    const seen: Set<string> = new Set();
    const messages: string[] = [];
    for (const reason of reasons) {
        const text: string = surplusReasonText(t, reason);
        if (!seen.has(text)) {
            seen.add(text);
            messages.push(text);
        }
    }
    return messages;
}
