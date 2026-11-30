import type { TFunction } from 'i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { formatMonthName } from '@/shared/lib/format/date';
import type { SupportedLocale } from '@/shared/lib/locale';
import type { LearnFeedReview } from '../types';

const MINUS_SIGN: string = '−';
const PERCENT_BASE: number = 100;
const TENTHS: number = 10;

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

function flooredCoverage(pct: number): { readonly value: number; readonly digits: number } {
    if (pct >= 1) {
        return { value: Math.floor(pct), digits: 0 };
    }
    return { value: Math.floor(pct * TENTHS) / TENTHS, digits: 1 };
}

export function formatCoveragePct(pct: number, locale: SupportedLocale): string {
    const { value, digits }: { readonly value: number; readonly digits: number } = flooredCoverage(pct);
    const formatter: Intl.NumberFormat = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: digits });
    return formatter.format(value / PERCENT_BASE);
}

export function reviewSustainLine(t: TFunction<'study'>, review: LearnFeedReview, locale: SupportedLocale): string | null {
    const pct: number | null = review.sustainCoveragePct;
    if (pct === null) {
        return null;
    }
    return t('feed.review.sustain', { pct: formatCoveragePct(pct, locale), month: formatMonthName(review.month, locale) });
}
