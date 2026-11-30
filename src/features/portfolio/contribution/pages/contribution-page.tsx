import type { ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { FailureAlert } from '@/shared/ui/failure-alert';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { useClasses } from '../../api/use-classes.query';
import { useOverview } from '../../api/use-overview.query';
import { usePortfolioSettings } from '../../api/use-portfolio-settings.query';
import { BaseCurrencySwitch } from '../../components/base-currency-switch';
import { hasNoTargets } from '../../targets/lib/moderate-targets';
import type { ClassesResponse, Overview, PortfolioSettings } from '../../types';
import { ContributionPlanner } from '../components/contribution-planner';
import { MyTargetsCard } from '../components/my-targets-card';

function ScreenLoading(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    return (
        <Loading label={t('myTargets.loading')} className="flex flex-col gap-section">
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-72 w-full" />
        </Loading>
    );
}

interface ScreenFailureProps {
    readonly error: Error;
    readonly title: string;
    readonly onRetry: () => void;
}

function ScreenFailure({ error, title, onRetry }: ScreenFailureProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    return (
        <div className="flex flex-col items-start gap-3">
            <FailureAlert error={error} title={title} />
            <Button variant="secondary" onClick={onRetry}>
                {t('myTargets.retry')}
            </Button>
        </div>
    );
}

interface ScreenContentProps {
    readonly classes: ClassesResponse;
    readonly settings: PortfolioSettings;
    readonly overview: Overview | undefined;
}

function ScreenContent({ classes, settings, overview }: ScreenContentProps): ReactElement {
    const firstTime: boolean = hasNoTargets(classes.data);
    return (
        <>
            {firstTime ? null : <ContributionPlanner currency={settings.baseCurrency} />}
            <MyTargetsCard classes={classes.data} overview={overview} currency={settings.baseCurrency} firstTime={firstTime} />
        </>
    );
}

function ContributionScreen(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const settings: UseQueryResult<PortfolioSettings> = usePortfolioSettings();
    const classes: UseQueryResult<ClassesResponse> = useClasses();
    const overview: UseQueryResult<Overview> = useOverview();
    if (settings.error !== null) {
        return (
            <ScreenFailure
                error={settings.error}
                title={t('settingsError')}
                onRetry={(): void => {
                    void settings.refetch();
                }}
            />
        );
    }
    if (classes.error !== null) {
        return (
            <ScreenFailure
                error={classes.error}
                title={t('myTargets.loadError')}
                onRetry={(): void => {
                    void classes.refetch();
                }}
            />
        );
    }
    if (settings.data === undefined || classes.data === undefined || overview.isPending) {
        return <ScreenLoading />;
    }
    return <ScreenContent classes={classes.data} settings={settings.data} overview={overview.data} />;
}

export function ContributionPage(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const { t: tc }: UseTranslationResponse<'common', undefined> = useTranslation();
    return (
        <section className="flex flex-col gap-section">
            <div className="flex flex-col gap-3 min-[560px]:flex-row min-[560px]:items-start min-[560px]:justify-between">
                <div>
                    <h2 className="text-xl font-extrabold">{tc('navPortfolioContribution')}</h2>
                    <p className="max-w-2xl text-sm text-content-muted">{t('subtitle')}</p>
                </div>
                <BaseCurrencySwitch />
            </div>
            <ContributionScreen />
        </section>
    );
}
