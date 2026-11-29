import type { ReactElement } from 'react';
import { Info } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { TaxReportResponse } from '../types';

export function TaxDisclaimer(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    return (
        <p className="flex items-start gap-2 rounded-card border border-border bg-surface-muted p-3 text-sm text-content-muted">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {t('disclaimer')}
        </p>
    );
}

export function ReportNotes({ report }: { readonly report: TaxReportResponse }): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    const unchecked: boolean = report.codesFrom.exercise !== report.codesFrom.declarationExercise;
    if (!report.partial && !unchecked) {
        return null;
    }
    return (
        <ul className="flex flex-col gap-1 text-sm text-content">
            {report.partial ? <li>{t('partial', { year: report.year })}</li> : null}
            {unchecked ? (
                <li>
                    {t('codesUnchecked', {
                        exercise: report.codesFrom.exercise,
                        declarationExercise: report.codesFrom.declarationExercise
                    })}
                </li>
            ) : null}
        </ul>
    );
}
