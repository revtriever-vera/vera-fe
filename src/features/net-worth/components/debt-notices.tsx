import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatIsoDayMonth } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { itemName } from '../lib/item-name';
import type { NetWorthItem } from '../types';

export interface DebtNoticeProps {
    readonly item: NetWorthItem;
    readonly onAct: (() => void) | null;
}

export function EstimateNotice({ item, onAct }: DebtNoticeProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const locale: SupportedLocale = useLocale();
    return (
        <>
            <Badge tone="neutral">{t('row.estimated')}</Badge>
            <span>
                {t('row.paidSince', {
                    count: item.paidInstallmentsSince,
                    date: formatIsoDayMonth(item.valueDate, locale),
                    left: item.installmentsLeftNow ?? 0
                })}
            </span>
            {onAct === null ? null : (
                <Button variant="secondary" size="sm" aria-label={t('row.confirmNamed', { name: itemName(t, item) })} onClick={onAct}>
                    {t('row.confirm')}
                </Button>
            )}
        </>
    );
}

export function BrokenLinkNotice({ item, onAct }: DebtNoticeProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    return (
        <>
            <Badge tone="caution">{t('row.linkBroken')}</Badge>
            {onAct === null ? null : (
                <Button variant="secondary" size="sm" aria-label={t('row.pickOtherNamed', { name: itemName(t, item) })} onClick={onAct}>
                    {t('row.pickOther')}
                </Button>
            )}
        </>
    );
}
