import type { ReactElement, ReactNode } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Alert } from '@/shared/ui/alert';
import { Money } from '@/shared/ui/money';
import { formatShortDay } from '../../imports/lib/import-summary-text';
import { formatDayOf } from '../lib/format-inbox-date';
import type { ReadyAttachment } from '../lib/item-view';
import type { InboxPreview } from '../types';

type Translate = UseTranslationResponse<'spendingInbox', undefined>['t'];

function periodText(t: Translate, preview: InboxPreview, locale: SupportedLocale): string {
    if (preview.periodStart === null || preview.periodEnd === null) {
        return t('preview.noPeriod');
    }
    return t('preview.period', { start: formatShortDay(preview.periodStart, locale), end: formatShortDay(preview.periodEnd, locale) });
}

function Stat({ label, children }: { readonly label: string; readonly children: ReactNode }): ReactElement {
    return (
        <div className="flex min-w-0 flex-col gap-0.5">
            <dt className="text-2xs text-content-muted">{label}</dt>
            <dd className="text-sm font-semibold text-content tabular-nums">{children}</dd>
        </div>
    );
}

function PreviewStats({ preview }: { readonly preview: InboxPreview }): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    return (
        <dl className="grid grid-cols-2 gap-3 min-[480px]:grid-cols-3">
            <Stat label={t('preview.outflow')}>
                <Money amountMinor={preview.outflowMinor} currency={preview.currency} />
            </Stat>
            <Stat label={t('preview.inflow')}>
                <Money amountMinor={preview.inflowMinor} currency={preview.currency} />
            </Stat>
            <Stat label={t('preview.uncategorized')}>
                {preview.uncategorized === null ? t('preview.uncategorizedUnknown') : String(preview.uncategorized)}
            </Stat>
        </dl>
    );
}

function PreviewNotes({ preview }: { readonly preview: InboxPreview }): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const locale: SupportedLocale = useLocale();
    return (
        <>
            {preview.origin === 'model' ? <p className="text-2xs text-content-muted">{t('preview.byModel')}</p> : null}
            {preview.pagesNotRead > 0 ? (
                <p className="text-2xs text-caution">{t('preview.pagesNotRead', { count: preview.pagesNotRead })}</p>
            ) : null}
            {preview.alreadyImportedAt === null ? null : (
                <Alert tone="caution" title={t('preview.alreadyImported', { date: formatDayOf(preview.alreadyImportedAt, locale) })} />
            )}
        </>
    );
}

export function AttachmentPreview({ ready }: { readonly ready: ReadyAttachment }): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const locale: SupportedLocale = useLocale();
    const { attachment, preview } = ready;
    return (
        <div className="flex flex-col gap-3 rounded-control border border-border p-3">
            <div className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-semibold text-content">{preview.institution ?? t('preview.institutionUnknown')}</span>
                <span className="text-2xs text-content-muted">
                    {t('preview.transactions', { count: preview.transactions })} · {periodText(t, preview, locale)}
                </span>
                <span className="font-mono text-2xs break-all text-content-subtle">{attachment.fileName}</span>
            </div>
            <PreviewStats preview={preview} />
            <PreviewNotes preview={preview} />
        </div>
    );
}
