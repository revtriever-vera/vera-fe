import { useId, type ReactElement, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import type { UseQueryResult } from '@tanstack/react-query';
import { ArrowRight, LineChart } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { formatMonthYear } from '@/shared/lib/format/date';
import { formatNumber } from '@/shared/lib/format/number';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { buttonVariants } from '@/shared/ui/button';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { useEvolution } from '../api/use-evolution.query';
import { PLOT_HEIGHT, PLOT_WIDTH } from '@/shared/lib/chart-scale';
import { lineRuns, valueCeiling } from '../lib/evolution-paths';
import { previewView, type PreviewView } from '../lib/evolution-preview';
import { windowEstimated } from '../lib/evolution-view-model';
import { useEvolutionFormat, type EvolutionFormat } from '../lib/use-evolution-format';
import { PREVIEW_STATE, type Evolution, type EvolutionPoint, type EvolutionStatus } from '../types';
import { EstimatedBadge } from './estimated-badge';
import { EstimatedKey, NetWorthLines, netWorthTitle } from './net-worth-lines';

export interface EvolutionPreviewProps {
    readonly firstMonth: string;
    readonly operationCount: number;
    readonly contributionMinor: number;
    readonly currency: string;
    readonly status: EvolutionStatus;
}

type LineView = Extract<PreviewView, { kind: 'line' }>;

function Sparkline({ points, format }: { readonly points: readonly EvolutionPoint[]; readonly format: EvolutionFormat }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const title: string = netWorthTitle(t, points[0] as EvolutionPoint, points.at(-1) as EvolutionPoint, format);
    return (
        <svg
            role="img"
            aria-label={title}
            viewBox={`0 0 ${String(PLOT_WIDTH)} ${String(PLOT_HEIGHT)}`}
            preserveAspectRatio="none"
            className="h-12 w-full overflow-visible"
        >
            <title>{title}</title>
            <NetWorthLines runs={lineRuns(points, valueCeiling(points))} />
        </svg>
    );
}

function LineArea({ view }: { readonly view: LineView }): ReactElement | null {
    const format: EvolutionFormat = useEvolutionFormat(view.currency);
    if (view.points.length < 2) {
        return null;
    }
    return (
        <div className="flex flex-col gap-1">
            <Sparkline points={view.points} format={format} />
            {windowEstimated(view.points) ? <EstimatedKey /> : null}
        </div>
    );
}

function PreviewBody({ view }: { readonly view: PreviewView }): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    if (view.kind === PREVIEW_STATE.building) {
        return (
            <output className="flex items-center gap-2 text-xs text-content-muted">
                <LineChart aria-hidden="true" className="size-4 shrink-0 animate-pulse text-accent-strong motion-reduce:animate-none" />
                {t('preview.building')}
            </output>
        );
    }
    if (view.kind === PREVIEW_STATE.loading) {
        return (
            <Loading label={t('loading')}>
                <Skeleton className="h-12 w-full" />
            </Loading>
        );
    }
    return view.kind === PREVIEW_STATE.line ? <LineArea view={view} /> : null;
}

function Figure({ label, value, badge }: { readonly label: string; readonly value: string; readonly badge?: ReactNode }): ReactElement {
    return (
        <div className="flex min-w-0 flex-col">
            <dt className="text-xs text-content-muted">{label}</dt>
            <dd className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="numeric text-base font-bold">{value}</span>
                {badge}
            </dd>
        </div>
    );
}

interface FiguresProps {
    readonly contribution: string | null;
    readonly view: PreviewView;
}

function TodayFigure({ view }: { readonly view: LineView }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const locale: SupportedLocale = useLocale();
    return (
        <Figure
            label={t('preview.today')}
            value={formatCurrency(view.todayMinor, view.currency, locale)}
            badge={view.todayEstimatedBps > 0 ? <EstimatedBadge shareBps={view.todayEstimatedBps} /> : undefined}
        />
    );
}

function Figures({ contribution, view }: FiguresProps): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const line: boolean = view.kind === PREVIEW_STATE.line;
    if (contribution === null && !line) {
        return null;
    }
    return (
        <dl className="m-0 flex flex-wrap gap-x-6 gap-y-2">
            {contribution === null ? null : <Figure label={t('preview.contributed')} value={contribution} />}
            {view.kind === PREVIEW_STATE.line ? <TodayFigure view={view} /> : null}
        </dl>
    );
}

export function EvolutionPreview({ firstMonth, operationCount, contributionMinor, currency, status }: EvolutionPreviewProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const locale: SupportedLocale = useLocale();
    const titleId: string = useId();
    const query: UseQueryResult<Evolution> = useEvolution(undefined);
    const view: PreviewView = previewView({ data: query.data, failed: query.isError, sent: status });
    return (
        <section aria-labelledby={titleId} className="flex flex-col gap-3 rounded-card border border-border bg-surface p-3 text-content">
            <div className="flex flex-col gap-0.5">
                <h3 id={titleId} className="m-0 text-sm font-semibold">
                    {t('preview.title', { month: formatMonthYear(firstMonth, locale) })}
                </h3>
                <p className="m-0 text-xs text-content-muted">
                    {t('preview.operations', { count: operationCount, formatted: formatNumber(operationCount, locale) })}
                </p>
            </div>
            <Figures contribution={contributionMinor > 0 ? formatCurrency(contributionMinor, currency, locale) : null} view={view} />
            <PreviewBody view={view} />
            <Link to="/portfolio/evolution" className={buttonVariants({ variant: 'secondary', size: 'sm', className: 'self-start' })}>
                {t('preview.open')}
                <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
        </section>
    );
}
