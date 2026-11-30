import { useId, type ReactElement, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { Zap } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { buttonVariants } from '@/shared/ui/button';
import { InfoHint } from '@/shared/ui/info-hint';
import { Money } from '@/shared/ui/money';
import { ManualTotalLine } from '../../components/manual-total-line';
import { formatShareBps } from '../../lib/format-bps';
import { DEVIATION_STATUS, type Overview } from '../../types';
import { buildOverviewViewModel, type Callout, type ClassRow } from '../lib/overview-view-model';
import { ClassTargetBars, sortByDistance } from './class-target-bars';
import { LargestDeviationCallout } from './largest-deviation-callout';
import { QualityNotice } from './quality-notice';

export interface PortfolioTargetCardProps {
    readonly overview: Overview;
    readonly info: string;
    readonly footer?: ReactNode;
}

function Fact({ label, children }: { readonly label: string; readonly children: ReactNode }): ReactElement {
    return (
        <div className="flex min-w-0 flex-col gap-0.5">
            <dt className="text-xs font-medium text-content-muted">{label}</dt>
            <dd className="numeric text-base font-semibold text-content">{children}</dd>
        </div>
    );
}

function Facts({ overview }: { readonly overview: Overview }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    const locale: SupportedLocale = useLocale();
    return (
        <dl className="flex flex-wrap gap-x-8 gap-y-3">
            <Fact label={t('total.label')}>
                <Money amountMinor={overview.totalMinor} currency={overview.baseCurrency} />
                <ManualTotalLine amountMinor={overview.quality.manualValueMinor} currency={overview.baseCurrency} />
            </Fact>
            <Fact label={t('total.dollarExposure')}>{formatShareBps(overview.dollarExposure.shareBps, locale)}</Fact>
        </dl>
    );
}

function ContributeLink(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    return (
        <Link to="/portfolio/contribution" className={buttonVariants({ variant: 'secondary', size: 'sm', className: 'self-start' })}>
            <Zap aria-hidden="true" className="size-3.5" />
            {t('callout.action')}
        </Link>
    );
}

function largestDistance(row: ClassRow | undefined): Callout | null {
    if (row === undefined || row.deviationBps === 0) {
        return null;
    }
    return {
        classId: row.classId,
        systemKey: row.systemKey,
        name: row.name,
        status: row.deviationBps > 0 ? DEVIATION_STATUS.above : DEVIATION_STATUS.below,
        deviationBps: row.deviationBps
    };
}

export function PortfolioTargetCard({ overview, info, footer = null }: PortfolioTargetCardProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    const headingId: string = useId();
    const rows: readonly ClassRow[] = sortByDistance(buildOverviewViewModel(overview).rows);
    const callout: Callout | null = largestDistance(rows[0]);
    return (
        <section aria-labelledby={headingId} className="surface-card flex min-w-0 flex-col gap-4 p-5">
            <div className="flex items-center gap-1.5">
                <h2 id={headingId} className="text-base font-semibold text-content">
                    {t('block.title')}
                </h2>
                <InfoHint title={t('block.title')} text={info} />
            </div>
            <Facts overview={overview} />
            {callout === null ? <ContributeLink /> : <LargestDeviationCallout callout={callout} />}
            <ClassTargetBars rows={rows} currency={overview.baseCurrency} highlightId={callout?.classId ?? null} />
            <QualityNotice quality={overview.quality} />
            {footer}
        </section>
    );
}
