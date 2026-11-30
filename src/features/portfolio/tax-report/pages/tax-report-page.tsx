import type { ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { HolderParam } from '../../lib/holder-filter';
import { usePeople, type PeopleState } from '../../lib/people-context';
import { useHolderParam } from '../../lib/use-holder-param';
import { useTaxReport } from '../api/use-tax-report.query';
import { HolderReport } from '../components/holder-report';
import { TaxReportHeader } from '../components/tax-report-header';
import { ReportNotes, TaxDisclaimer } from '../components/tax-report-notes';
import { TaxReportEmpty, TaxReportFailure, TaxReportLoading, TaxReportUnavailable } from '../components/tax-report-states';
import { holderGroups, type HolderGroup } from '../lib/holder-groups';
import { reportViewOf, type ReportView } from '../lib/report-view';
import { reportRangeOf } from '../lib/report-range';
import { useOutOfRangeRedirect } from '../lib/use-out-of-range-redirect';
import { useReportYear } from '../lib/use-report-year';
import type { TaxReportResponse } from '../types';

function ReportContent({ report }: { readonly report: TaxReportResponse }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    const { people, multi }: PeopleState = usePeople();
    const groups: readonly HolderGroup[] = holderGroups(report.holders, multi, { people, account: t('holderAll') });
    return (
        <div className="flex flex-col gap-8">
            <ReportNotes report={report} />
            {groups.map((group: HolderGroup): ReactElement => (
                <HolderReport key={group.key} group={group} year={report.year} partial={report.partial} />
            ))}
        </div>
    );
}

function ReportBody({ query }: { readonly query: UseQueryResult<TaxReportResponse> }): ReactElement {
    const view: ReportView = reportViewOf(query);
    if (view.kind === 'content') {
        return <ReportContent report={view.report} />;
    }
    if (view.kind === 'failure') {
        return (
            <TaxReportFailure
                error={view.error}
                onRetry={(): void => {
                    void query.refetch();
                }}
            />
        );
    }
    if (view.kind === 'empty') {
        return <TaxReportEmpty />;
    }
    return view.kind === 'unavailable' ? <TaxReportUnavailable /> : <TaxReportLoading />;
}

export function TaxReportPage(): ReactElement {
    const year: number = useReportYear();
    const holder: HolderParam = useHolderParam();
    const query: UseQueryResult<TaxReportResponse> = useTaxReport(year, holder);
    useOutOfRangeRedirect(query, year);
    return (
        <section className="flex flex-col gap-section">
            <TaxReportHeader year={year} range={reportRangeOf(query)} />
            <TaxDisclaimer />
            <ReportBody query={query} />
        </section>
    );
}
