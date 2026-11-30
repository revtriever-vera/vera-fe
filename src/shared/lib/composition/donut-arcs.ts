export interface DonutArc {
    readonly start: number;
    readonly length: number;
}

const MIN_ARC: number = 0.75;

export function donutArcs(values: readonly number[], circumference: number, gap: number): readonly DonutArc[] {
    const total: number = values.reduce((sum: number, value: number): number => sum + Math.max(value, 0), 0);
    if (total <= 0) {
        return values.map((): DonutArc => ({ start: 0, length: 0 }));
    }
    const visible: number = values.filter((value: number): boolean => value > 0).length;
    const spacing: number = visible > 1 ? gap : 0;
    let cursor: number = 0;
    return values.map((value: number): DonutArc => {
        const span: number = (Math.max(value, 0) / total) * circumference;
        const arc: DonutArc = { start: cursor + spacing / 2, length: span === 0 ? 0 : Math.max(span - spacing, MIN_ARC) };
        cursor += span;
        return arc;
    });
}

export function shareOf(value: number, total: number): number {
    return total <= 0 ? 0 : Math.max(value, 0) / total;
}

export function formatShare(share: number, locale: string): string {
    return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }).format(share);
}
