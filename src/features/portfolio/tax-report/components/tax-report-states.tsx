import type { ReactElement } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { FailureAlert } from '@/shared/ui/failure-alert';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { ImportOperationsButton } from '../../imports/components/import-operations-button';

export function TaxReportLoading(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    return (
        <Loading label={t('loading')} className="flex flex-col gap-3">
            <Skeleton className="h-56 w-full" />
            <Skeleton className="h-56 w-full" />
        </Loading>
    );
}

export function TaxReportEmpty(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    return (
        <EmptyState
            icon={<FileSpreadsheet className="size-6" />}
            title={t('empty.title')}
            description={t('empty.description')}
            action={<ImportOperationsButton />}
        />
    );
}

export function TaxReportUnavailable(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    return <EmptyState title={t('unavailable.title')} description={t('unavailable.description')} />;
}

export function TaxReportFailure({ error, onRetry }: { readonly error: Error; readonly onRetry: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    return (
        <div className="flex flex-col items-start gap-3">
            <FailureAlert error={error} title={t('loadError')} />
            <Button variant="secondary" onClick={onRetry}>
                {t('retry')}
            </Button>
        </div>
    );
}
