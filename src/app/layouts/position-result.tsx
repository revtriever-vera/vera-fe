import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useNetWorth } from '@/features/net-worth/api/use-net-worth.query';
import { useOverview } from '@/features/portfolio/api/use-overview.query';
import { usePortfolioSettings } from '@/features/portfolio/api/use-portfolio-settings.query';
import { useClassLabel, type ClassLabel } from '@/features/portfolio/lib/use-class-label';
import { formatTargetBps } from '@/features/portfolio/lib/format-bps';
import type { Overview, OverviewClass } from '@/features/portfolio/types';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Money } from '@/shared/ui/money';
import { Button } from '@/shared/ui/button';
import { Loading, Skeleton } from '@/shared/ui/skeleton';

function Comparison({ portfolio, defined }: { readonly portfolio: Overview; readonly defined: boolean }): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const locale: SupportedLocale = useLocale();
    const label: ClassLabel = useClassLabel();
    return (
        <>
            <table className="w-full text-end tabular-nums">
                <caption className="pb-1 text-start font-semibold">{defined ? t('positionDefined') : t('positionSuggested')}</caption>
                <thead>
                    <tr>
                        <th className="text-start">{t('positionClass')}</th>
                        <th>{t('positionToday')}</th>
                        <th>{t('positionTarget')}</th>
                    </tr>
                </thead>
                <tbody>
                    {portfolio.classes.map((row: OverviewClass): ReactElement => (
                        <tr key={row.classId}>
                            <th scope="row" className="text-start font-normal">
                                {label(row.systemKey, row.name)}
                            </th>
                            <td>{formatTargetBps(row.shareBps, locale)}</td>
                            <td>{formatTargetBps(row.targetBps, locale)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
            {portfolio.unclassifiedMinor > 0 ? (
                <p>
                    {t('positionUnclassified')} <Money amountMinor={portfolio.unclassifiedMinor} currency={portfolio.baseCurrency} />
                </p>
            ) : null}
        </>
    );
}

export function PositionResult(): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const worth: ReturnType<typeof useNetWorth> = useNetWorth();
    const overview: ReturnType<typeof useOverview> = useOverview();
    const settings: ReturnType<typeof usePortfolioSettings> = usePortfolioSettings();
    if (worth.isError || overview.isError || settings.isError)
        return (
            <Button
                variant="secondary"
                size="lg"
                onClick={() => {
                    void worth.refetch();
                    void overview.refetch();
                    void settings.refetch();
                }}
            >
                {t('positionRetry')}
            </Button>
        );
    if (!worth.data || !overview.data || !settings.data)
        return (
            <Loading label={t('loading')}>
                <Skeleton className="h-56" />
            </Loading>
        );
    return (
        <div className="flex flex-col gap-2 rounded-control bg-surface p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                {t('positionNet')}
                <Money amountMinor={worth.data.netMinor} currency={worth.data.baseCurrency} className="text-lg" />
            </div>
            {worth.data.missingRate || worth.data.investments.missingQuotes > 0 ? <p>{t('positionPartial')}</p> : null}
            <Comparison portfolio={overview.data} defined={settings.data.targetsDefined} />
        </div>
    );
}
