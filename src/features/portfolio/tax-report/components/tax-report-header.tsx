import { useId, type ReactElement } from 'react';
import { useNavigate, type UseNavigateResult } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { PageHeader } from '@/shared/ui/page-header';
import { SelectMenu, type SelectChoice } from '@/shared/ui/select-menu';
import { HolderFilter } from '../../components/holder-filter';
import { reportYearChoices } from '../lib/report-year';
import type { ReportYearRange } from '../types';

interface YearProps {
    readonly year: number;
    readonly range: ReportYearRange | null;
}

function YearSelect({ year, range }: YearProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    const labelId: string = useId();
    const navigate: UseNavigateResult<string> = useNavigate();
    const choices: readonly SelectChoice[] = reportYearChoices(range, year).map((option: number): SelectChoice => ({
        value: String(option),
        label: String(option),
        warning: null
    }));
    const change = (next: string): void => {
        void navigate({
            to: '.',
            search: (previous: Record<string, unknown>): Record<string, unknown> => ({ ...previous, year: Number(next) }),
            replace: true
        });
    };
    return (
        <div className="flex items-center gap-2">
            <span id={labelId} className="text-sm text-content-muted">
                {t('year.label')}
            </span>
            <SelectMenu
                value={String(year)}
                choices={choices}
                placeholder={t('year.label')}
                ariaLabelledBy={labelId}
                className="w-28"
                onChange={change}
            />
        </div>
    );
}

export function TaxReportHeader({ year, range }: YearProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    return (
        <PageHeader
            title={t('title')}
            actions={
                <>
                    <YearSelect year={year} range={range} />
                    <HolderFilter />
                </>
            }
        />
    );
}
