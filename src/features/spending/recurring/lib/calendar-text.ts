import type { TFunction } from 'i18next';

export function calendarAmountText(
    amountMinor: number,
    isEstimate: boolean,
    format: (amountMinor: number) => string,
    t: TFunction<'spendingRecurring'>
): string {
    const amount: string = format(amountMinor);
    return isEstimate ? t('value.estimate', { amount }) : amount;
}
