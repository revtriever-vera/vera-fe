import type { ReactElement, ReactNode } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatIsoDate } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import { InfoHint } from '@/shared/ui/info-hint';
import type { SupportedLocale } from '@/shared/lib/locale';
import { valueSourceKey } from '../../lib/value-source';
import type { HoldingView } from '../../types';

export function SourceCell({ holding }: { readonly holding: HoldingView }): ReactElement {
    const { t }: UseTranslationResponse<'portfolio', undefined> = useTranslation('portfolio');
    const locale: SupportedLocale = useLocale();
    return (
        <span className="flex flex-col text-xs text-content-muted">
            <span>{t(valueSourceKey(holding.valueSource))}</span>
            {holding.priceDate === null ? null : <span>{formatIsoDate(holding.priceDate, locale)}</span>}
        </span>
    );
}

export function useSourceText(holding: HoldingView): string {
    const { t }: UseTranslationResponse<'portfolio', undefined> = useTranslation('portfolio');
    const locale: SupportedLocale = useLocale();
    const source: string = t(valueSourceKey(holding.valueSource));
    return holding.priceDate === null ? source : `${source} · ${formatIsoDate(holding.priceDate, locale)}`;
}

export function SourceTip({ holding, children }: { readonly holding: HoldingView; readonly children: ReactNode }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const text: string = useSourceText(holding);
    return (
        <span className="inline-flex items-start gap-1.5">
            {children}
            <InfoHint title={t('columns.source')} text={text} className="mt-0.5" />
        </span>
    );
}
