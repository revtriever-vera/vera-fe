import type { ReactElement } from 'react';
import { useNavigate, type UseNavigateResult } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { SegmentedControl, type SegmentedOption } from '@/shared/ui/segmented-control';
import { DEFAULT_RANGE, EVOLUTION_RANGES, type EvolutionRange } from '../types';

export interface RangeSelectProps {
    readonly value: EvolutionRange;
}

export function RangeSelect({ value }: RangeSelectProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const navigate: UseNavigateResult<string> = useNavigate();
    const options: readonly SegmentedOption<EvolutionRange>[] = EVOLUTION_RANGES.map(
        (range: EvolutionRange): SegmentedOption<EvolutionRange> => ({ value: range, label: t(`range.${range}`) })
    );
    const change = (next: EvolutionRange): void => {
        void navigate({
            to: '.',
            search: (previous: Record<string, unknown>): Record<string, unknown> => ({
                ...previous,
                range: next === DEFAULT_RANGE ? undefined : next
            }),
            replace: true
        });
    };
    return (
        <div className="max-w-full overflow-x-auto">
            <SegmentedControl label={t('range.label')} options={options} value={value} onChange={change} />
        </div>
    );
}
