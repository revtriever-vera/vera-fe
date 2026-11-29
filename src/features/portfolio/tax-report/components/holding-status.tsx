import type { ReactElement } from 'react';
import { CircleCheck, Info, TriangleAlert, type LucideIcon } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { formatIsoDate } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Badge } from '@/shared/ui/badge';
import { formatQuantity } from '../../assets/lib/format-quantity';
import {
    QUANTITY_DECIMALS,
    REPORT_CURRENCY,
    TAX_REPORT_REASONS,
    TAX_REPORT_STATUSES,
    type TaxReportAsset,
    type TaxReportStatus
} from '../types';

type Translate = UseTranslationResponse<'portfolioTaxReport', undefined>['t'];

const TONES: Record<TaxReportStatus, 'positive' | 'caution' | 'neutral'> = {
    verified: 'positive',
    incomplete_history: 'caution',
    no_history: 'neutral'
};

const ICONS: Record<TaxReportStatus, LucideIcon> = {
    verified: CircleCheck,
    incomplete_history: TriangleAlert,
    no_history: Info
};

function operationsText(t: Translate, asset: TaxReportAsset, locale: SupportedLocale): string | null {
    if (asset.firstTradeDate === null || asset.lastTradeDate === null) {
        return null;
    }
    return t('operations', {
        count: asset.operationsCount,
        first: formatIsoDate(asset.firstTradeDate, locale),
        last: formatIsoDate(asset.lastTradeDate, locale)
    });
}

function todayText(t: Translate, asset: TaxReportAsset, locale: SupportedLocale): string | null {
    if (asset.today === null) {
        return null;
    }
    const quantity: string = formatQuantity(asset.today.quantity, QUANTITY_DECIMALS, locale);
    if (asset.today.costMinor === null) {
        return t('todayPositionNoCost', { quantity });
    }
    return t('todayPosition', { quantity, cost: formatCurrency(asset.today.costMinor, REPORT_CURRENCY, locale) });
}

function detailLines(t: Translate, asset: TaxReportAsset, locale: SupportedLocale): readonly string[] {
    if (asset.status === TAX_REPORT_STATUSES.verified) {
        return [operationsText(t, asset, locale)].filter((line: string | null): line is string => line !== null);
    }
    const reason: string | null = asset.reason === null ? null : t(`reason.${asset.reason}`);
    return [reason, todayText(t, asset, locale)].filter((line: string | null): line is string => line !== null);
}

function statusText(t: Translate, asset: TaxReportAsset): string {
    if (asset.reason === TAX_REPORT_REASONS.bonusCost) {
        return t('status.bonus_cost');
    }
    return t(`status.${asset.status}`);
}

export function HoldingStatus({ asset }: { readonly asset: TaxReportAsset }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    const locale: SupportedLocale = useLocale();
    const Icon: LucideIcon = ICONS[asset.status];
    return (
        <div className="flex flex-col items-start gap-1">
            <Badge tone={TONES[asset.status]} className="whitespace-normal">
                <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                {statusText(t, asset)}
            </Badge>
            {detailLines(t, asset, locale).map((line: string): ReactElement => (
                <p key={line} className="text-xs text-content-muted">
                    {line}
                </p>
            ))}
        </div>
    );
}
