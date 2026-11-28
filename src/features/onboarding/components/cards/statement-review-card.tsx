import type { ReactElement, ReactNode } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatIsoDate } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Money } from '@/shared/ui/money';
import { Table, type TableColumn } from '@/shared/ui/table';
import { readStatementReview, type StatementReviewFields, type StatementSampleRow } from '../../lib/card-fields';
import type { MessageCardProps } from './card-props';

const TABLE_WIDTH: string = 'min-w-0';

function useSampleColumns(currency: string): readonly TableColumn<StatementSampleRow>[] {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const locale: SupportedLocale = useLocale();
    return [
        { key: 'date', header: t('statementDate'), render: (row: StatementSampleRow): string => formatIsoDate(row.date, locale) },
        { key: 'description', header: t('statementDescription'), render: (row: StatementSampleRow): string => row.description },
        {
            key: 'amount',
            header: t('statementAmount'),
            align: 'right',
            render: (row: StatementSampleRow): ReactElement => (
                <Money amountMinor={row.amountMinor} currency={currency} tone={row.amountMinor > 0 ? 'positive' : 'default'} />
            )
        }
    ];
}

function Stat({ label, children }: { readonly label: string; readonly children: ReactNode }): ReactElement {
    return (
        <div className="flex min-w-0 flex-col gap-0.5 rounded-control bg-surface-muted px-2.5 py-2">
            <dt className="text-xs text-content-muted">{label}</dt>
            <dd className="m-0 font-bold [overflow-wrap:anywhere]">{children}</dd>
        </div>
    );
}

function Totals({ fields }: { readonly fields: StatementReviewFields }): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    return (
        <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-2 text-sm">
            <Stat label={t('statementTransactions')}>
                <span className="numeric">{fields.transactions}</span>
            </Stat>
            <Stat label={t('statementOutflow')}>
                <Money amountMinor={fields.outflowMinor} currency={fields.currency} />
            </Stat>
            <Stat label={t('statementInflow')}>
                <Money amountMinor={fields.inflowMinor} currency={fields.currency} />
            </Stat>
        </dl>
    );
}

function Period({ fields }: { readonly fields: StatementReviewFields }): ReactElement | null {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const locale: SupportedLocale = useLocale();
    if (fields.periodStart === null || fields.periodEnd === null) {
        return null;
    }
    const start: string = formatIsoDate(fields.periodStart, locale);
    const end: string = formatIsoDate(fields.periodEnd, locale);
    return (
        <p className="m-0 text-xs text-content-muted">
            {start === end ? t('statementPeriodDay', { day: start }) : t('statementPeriod', { start, end })}
        </p>
    );
}

function Footnotes({ fields }: { readonly fields: StatementReviewFields }): ReactElement | null {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const hidden: number = fields.transactions - fields.sample.length;
    if (hidden <= 0 && fields.pagesNotRead === 0) {
        return null;
    }
    return (
        <div className="flex flex-col gap-1 text-xs text-content-subtle">
            {hidden > 0 && fields.sample.length > 0 ? <p className="m-0">{t('statementMore', { count: hidden })}</p> : null}
            {fields.pagesNotRead > 0 ? <p className="m-0">{t('statementPagesNotRead', { count: fields.pagesNotRead })}</p> : null}
        </div>
    );
}

export function StatementReviewCard({ card, open }: MessageCardProps): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const fields: StatementReviewFields = readStatementReview(card);
    const columns: readonly TableColumn<StatementSampleRow>[] = useSampleColumns(fields.currency);
    return (
        <div className={cn('flex flex-col gap-2 text-content', !open && 'opacity-60')}>
            <Totals fields={fields} />
            <Period fields={fields} />
            {fields.sample.length === 0 ? null : (
                <Table
                    label={t('statementSampleLabel')}
                    columns={columns}
                    rows={fields.sample}
                    rowKey={(row: StatementSampleRow): string => `${row.date}-${row.description}-${String(row.amountMinor)}`}
                    minWidthClass={TABLE_WIDTH}
                />
            )}
            <Footnotes fields={fields} />
        </div>
    );
}
