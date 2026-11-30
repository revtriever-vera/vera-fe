import type { TFunction } from 'i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import type { SupportedLocale } from '@/shared/lib/locale';
import type { LearnFeedReview } from '../types';

const MINUS_SIGN: string = '−';
const PERCENT_BASE: number = 100;

export function formatSignedPct(pct: number, locale: SupportedLocale): string {
    const formatter: Intl.NumberFormat = new Intl.NumberFormat(locale, {
        style: 'percent',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
        signDisplay: 'exceptZero'
    });
    return formatter.format(pct / PERCENT_BASE).replace('-', MINUS_SIGN);
}

export function reviewHeadline(t: TFunction<'study'>, review: LearnFeedReview, locale: SupportedLocale): string {
    const income: string = formatCurrency(review.incomeMinor, review.baseCurrency, locale);
    const ret: string | null = review.returnPct === null ? null : formatSignedPct(review.returnPct, locale);
    const mover: LearnFeedReview['topMover'] = review.topMover;
    if (ret !== null && mover !== null) {
        return t('feed.review.headline.full', {
            ret,
            symbol: mover.symbol,
            variation: formatSignedPct(mover.variationPct, locale),
            income
        });
    }
    if (ret !== null) {
        return t('feed.review.headline.returnOnly', { ret, income });
    }
    if (mover !== null) {
        return t('feed.review.headline.noReturn', { symbol: mover.symbol, variation: formatSignedPct(mover.variationPct, locale), income });
    }
    return t('feed.review.headline.empty');
}
