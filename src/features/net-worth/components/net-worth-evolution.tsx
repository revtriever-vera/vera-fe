import { useEffect, useId, useRef, useState, type ReactElement, type ReactNode, type RefObject } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Disclosure } from '@/shared/ui/disclosure';
import { FailureAlert } from '@/shared/ui/failure-alert';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { InfoHint } from '@/shared/ui/info-hint';
import { SegmentedControl, type SegmentedOption } from '@/shared/ui/segmented-control';
import { useNetWorthHistory } from '../api/use-net-worth-history.query';
import { evolutionRows, historySince, periodChange, type EvolutionRow, type PeriodChange } from '../lib/net-worth-evolution';
import { useHistoryFormat, type HistoryFormat } from '../lib/use-history-format';
import type { NetWorthHistory } from '../types';
import { EvolutionChart } from './evolution-chart';
import { EvolutionTable } from './evolution-table';
import { PeriodChangeLine } from './period-change-line';

export const EVOLUTION_ANCHOR: string = 'evolucao';

type EvolutionView = 'netWorth' | 'byClass';

const EVOLUTION_VIEWS: readonly EvolutionView[] = ['netWorth', 'byClass'];

export interface NetWorthEvolutionProps {
    readonly fromMonth?: string;
    readonly rangeControl?: ReactNode;
    readonly byClassSlot?: ReactNode;
    readonly periodSlot?: ReactNode;
}

function Waiting({ history }: { readonly history: NetWorthHistory }): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const format: HistoryFormat = useHistoryFormat(history.baseCurrency);
    return (
        <div className="surface-card flex flex-col gap-1 p-5 sm:p-6">
            <p className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-content">
                <span className="numeric">{t('evolution.todayValue', { value: format.money(history.current.netMinor) })}</span>
                {history.current.investmentsEstimated ? <Badge tone="neutral">{t('evolution.estimated')}</Badge> : null}
            </p>
            <p className="text-sm text-content-muted">{t('evolution.waiting')}</p>
        </div>
    );
}

function Series({ history }: { readonly history: NetWorthHistory }): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const format: HistoryFormat = useHistoryFormat(history.baseCurrency);
    const rows: readonly EvolutionRow[] = evolutionRows(history);
    const change: PeriodChange | null = periodChange(history);
    return (
        <div className="surface-card flex min-w-0 flex-col gap-3 p-5 sm:p-6">
            {change === null ? null : <PeriodChangeLine change={change} format={format} />}
            <EvolutionChart rows={rows} format={format} />
            <Disclosure label={t('evolution.showTable')}>
                <EvolutionTable rows={rows} format={format} />
            </Disclosure>
        </div>
    );
}

interface BodyProps {
    readonly query: UseQueryResult<NetWorthHistory>;
    readonly fromMonth: string | undefined;
}

function Body({ query, fromMonth }: BodyProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    if (query.data !== undefined) {
        const history: NetWorthHistory = historySince(query.data, fromMonth);
        return history.points.length === 0 ? <Waiting history={history} /> : <Series history={history} />;
    }
    if (query.error !== null) {
        return (
            <div className="flex flex-col items-start gap-3">
                <FailureAlert error={query.error} title={t('evolution.loadError')} />
                <Button variant="secondary" loading={query.isFetching} onClick={(): void => void query.refetch()}>
                    {t('retry')}
                </Button>
            </div>
        );
    }
    return (
        <Loading label={t('evolution.loading')}>
            <Skeleton className="h-56 w-full" />
        </Loading>
    );
}

function ViewSwitch({ view, onChange }: { readonly view: EvolutionView; readonly onChange: (view: EvolutionView) => void }): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const options: readonly SegmentedOption<EvolutionView>[] = EVOLUTION_VIEWS.map(
        (value: EvolutionView): SegmentedOption<EvolutionView> => ({ value, label: t(`evolution.view.${value}`) })
    );
    return <SegmentedControl label={t('evolution.view.label')} options={options} value={view} onChange={onChange} />;
}

function Heading({ id, controls }: { readonly id: string; readonly controls: ReactNode }): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    return (
        <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
                <h2 id={id} className="text-base font-semibold text-content">
                    {t('evolution.title')}
                </h2>
                <InfoHint title={t('evolution.title')} text={t('evolution.info')} />
            </div>
            <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">{controls}</div>
        </div>
    );
}

function useHashScroll(ready: boolean): RefObject<HTMLElement | null> {
    const ref: RefObject<HTMLElement | null> = useRef<HTMLElement>(null);
    useEffect((): void => {
        if (ready && window.location.hash === `#${EVOLUTION_ANCHOR}`) {
            ref.current?.scrollIntoView({ block: 'start' });
        }
    }, [ready]);
    return ref;
}

export function NetWorthEvolution({
    fromMonth,
    rangeControl = null,
    byClassSlot = null,
    periodSlot = null
}: NetWorthEvolutionProps): ReactElement {
    const headingId: string = useId();
    const [view, setView] = useState<EvolutionView>('netWorth');
    const history: UseQueryResult<NetWorthHistory> = useNetWorthHistory();
    const showByClass: boolean = byClassSlot !== null && view === 'byClass';
    const sectionRef: RefObject<HTMLElement | null> = useHashScroll(history.data !== undefined);
    return (
        <section ref={sectionRef} id={EVOLUTION_ANCHOR} aria-labelledby={headingId} className="flex min-w-0 scroll-mt-4 flex-col gap-3">
            <Heading
                id={headingId}
                controls={
                    <>
                        {byClassSlot === null ? null : <ViewSwitch view={view} onChange={setView} />}
                        {rangeControl}
                    </>
                }
            />
            {showByClass ? (
                byClassSlot
            ) : (
                <>
                    <Body query={history} fromMonth={fromMonth} />
                    {periodSlot}
                </>
            )}
        </section>
    );
}
