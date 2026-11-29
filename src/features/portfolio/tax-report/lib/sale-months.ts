import { SALE_NOTES, STOCK_SALES_REVIEW_LIMIT_MINOR, type SaleMonth, type SaleNote } from '../types';

function mergeMonth(seen: SaleMonth, month: SaleMonth): SaleMonth {
    const stocksSoldMinor: number = seen.stocksSoldMinor + month.stocksSoldMinor;
    return {
        month: seen.month,
        stocksSoldMinor,
        otherSoldMinor: seen.otherSoldMinor + month.otherSoldMinor,
        review: seen.review || month.review || stocksSoldMinor > STOCK_SALES_REVIEW_LIMIT_MINOR,
        unknownAmount: seen.unknownAmount || month.unknownAmount
    };
}

export function mergeSaleMonths(lists: readonly (readonly SaleMonth[] | undefined)[]): readonly SaleMonth[] | undefined {
    const known: readonly (readonly SaleMonth[])[] = lists.filter(
        (list: readonly SaleMonth[] | undefined): list is readonly SaleMonth[] => list !== undefined
    );
    if (known.length === 0) {
        return undefined;
    }
    const byMonth: Map<string, SaleMonth> = new Map<string, SaleMonth>();
    for (const month of known.flat()) {
        const seen: SaleMonth | undefined = byMonth.get(month.month);
        byMonth.set(month.month, seen === undefined ? month : mergeMonth(seen, month));
    }
    return [...byMonth.values()].sort((a: SaleMonth, b: SaleMonth): number => a.month.localeCompare(b.month));
}

export function saleNotes(month: SaleMonth): readonly SaleNote[] {
    if (!month.review) {
        return [];
    }
    const notes: readonly (SaleNote | null)[] = [
        month.stocksSoldMinor > STOCK_SALES_REVIEW_LIMIT_MINOR ? SALE_NOTES.stocks : null,
        month.otherSoldMinor > 0 ? SALE_NOTES.others : null,
        month.unknownAmount ? SALE_NOTES.unknown : null
    ];
    return notes.filter((note: SaleNote | null): note is SaleNote => note !== null);
}

export function needsReview(months: readonly SaleMonth[]): boolean {
    return months.some((month: SaleMonth): boolean => month.review);
}
