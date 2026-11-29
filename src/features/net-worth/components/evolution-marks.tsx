import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { NetSegment } from '../lib/net-worth-evolution';

const DASH: string = '6 5';

export function NetLines({ segments }: { readonly segments: readonly NetSegment[] }): ReactElement {
    return (
        <>
            {segments.map((segment: NetSegment): ReactElement => (
                <path
                    key={segment.d}
                    d={segment.d}
                    fill="none"
                    stroke="var(--color-chart-line)"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={segment.estimated ? DASH : undefined}
                    vectorEffect="non-scaling-stroke"
                />
            ))}
        </>
    );
}

export interface EvolutionLegendProps {
    readonly changes: boolean;
    readonly estimated: boolean;
}

export function EvolutionLegend({ changes, estimated }: EvolutionLegendProps): ReactElement | null {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    if (!changes && !estimated) {
        return null;
    }
    return (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-content-muted">
            {changes ? (
                <li className="flex items-center gap-2">
                    <span aria-hidden="true" className="size-2.5 shrink-0 rotate-45 rounded-[2px] border-2 border-chart-line bg-surface" />
                    {t('evolution.legendChange')}
                </li>
            ) : null}
            {estimated ? (
                <li className="flex items-center gap-2">
                    <svg aria-hidden="true" width="20" height="4" className="shrink-0">
                        <line x1="0" y1="2" x2="20" y2="2" stroke="var(--color-chart-line)" strokeWidth={2} strokeDasharray={DASH} />
                    </svg>
                    {t('evolution.legendEstimated')}
                </li>
            ) : null}
        </ul>
    );
}
