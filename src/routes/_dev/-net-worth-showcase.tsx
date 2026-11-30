import type { ReactElement } from 'react';
import { PortfolioTargetCard } from '@/features/portfolio/overview/components/portfolio-target-card';
import type { Overview, OverviewClass } from '@/features/portfolio/types';
import type { CompositionGroup } from '@/shared/lib/composition/composition.types';
import { DonutChart, type DonutChartText } from '@/shared/ui/donut-chart';

const CLASSES: readonly (readonly [string, number, number])[] = [
    ['Ações Brasil', 61200000, 2000],
    ['Ações EUA', 20900000, 2500],
    ['FIIs', 8000000, 1500],
    ['Renda fixa', 6500000, 3000],
    ['Cripto', 3400000, 1000]
];

const TOTAL: number = CLASSES.reduce((sum: number, row: readonly [string, number, number]): number => sum + row[1], 0);

function statusOf(deviation: number): OverviewClass['status'] {
    if (Math.abs(deviation) <= 300) {
        return 'within';
    }
    return deviation > 0 ? 'above' : 'below';
}

function overviewClass([name, value, target]: readonly [string, number, number], index: number): OverviewClass {
    const share: number = Math.round((value / TOTAL) * 10000);
    const deviation: number = share - target;
    return {
        classId: `c${String(index)}`,
        systemKey: null,
        name,
        displayName: name,
        colorKey: `c${String(index + 1)}`,
        valueMinor: value,
        shareBps: share,
        targetBps: target,
        deviationBps: deviation,
        status: statusOf(deviation),
        gapMinor: Math.round((target / 10000) * TOTAL) - value,
        holdingsCount: 3
    };
}

const OVERVIEW: Overview = {
    baseCurrency: 'BRL',
    asOf: '2026-11-29',
    toleranceBps: 300,
    empty: false,
    totalMinor: TOTAL,
    unclassifiedMinor: 0,
    dollarExposure: { valueMinor: 20900000, shareBps: 2090 },
    usdRate: null,
    classes: CLASSES.map((row: readonly [string, number, number], index: number): OverviewClass => overviewClass(row, index)),
    outsideCount: 3,
    largestDeviation: null,
    quality: {
        missingQuotes: 0,
        staleQuotes: 0,
        estimatedFixedIncome: 0,
        indexDataMissing: 0,
        missingRates: 0,
        manualPrices: 0,
        manualValueMinor: 0
    }
};

const GROUPS: readonly CompositionGroup[] = [
    {
        key: 'investments',
        label: 'Investimentos',
        slices: OVERVIEW.classes.map((item: OverviewClass, index: number) => ({
            key: item.classId,
            label: item.name ?? '',
            valueMinor: item.valueMinor,
            colorToken: `--color-class-${String(index + 1)}`
        }))
    },
    {
        key: 'assets',
        label: 'Bens',
        slices: [
            { key: 're', label: 'Imóvel', valueMinor: 45000000, colorToken: '--color-asset-real-estate' },
            { key: 'ca', label: 'Carro', valueMinor: 8000000, colorToken: '--color-asset-vehicle' },
            { key: 'fg', label: 'FGTS', valueMinor: 2500000, colorToken: '--color-asset-fgts' },
            { key: 'pe', label: 'Previdência', valueMinor: 6000000, colorToken: '--color-asset-pension' },
            { key: 'ot', label: 'Outro bem', valueMinor: 1500000, colorToken: '--color-asset-other' }
        ]
    }
];

const TEXT: DonutChartText = {
    centerLabel: 'Você tem',
    shareOfTotal: (share: string): string => `${share} do total`,
    legendLabel: 'Composição do que você tem',
    tableCaption: 'Quanto você tem',
    nameHeader: 'Nome',
    valueHeader: 'Valor',
    shareHeader: '% do total'
};

export function NetWorthShowcase(): ReactElement {
    return (
        <section className="flex flex-col gap-3">
            <h2 className="text-lg font-bold">Visão geral</h2>
            <div className="flex min-w-0 flex-col gap-section lg:flex-row lg:items-start">
                <div className="surface-card min-w-0 p-5 lg:flex-[3]">
                    <DonutChart groups={GROUPS} currency="BRL" text={TEXT} />
                </div>
                <div className="min-w-0 lg:flex-[2]">
                    <PortfolioTargetCard overview={OVERVIEW} info="Total investido: R$ 1.000.000,00." />
                </div>
            </div>
        </section>
    );
}
