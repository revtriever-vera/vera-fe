import { useState, type ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { RichBalloon } from '@/shared/ui/tooltip';
import { useSustain } from '../api/use-sustain.query';
import { sustainableInput, type SustainableInput } from '../lib/explain-rows';
import { readProjection } from '../lib/projection-view';
import { formatFloorPercent, formatWholeMoney } from '../lib/sustain-view';
import { useProjectionDraft, type ProjectionDraft } from '../lib/use-projection-draft';
import type { Sustain, SustainCoverage } from '../types';
import { ProgressRing } from './progress-ring';
import { SustainExplanation } from './sustain-explanation';
import { SustainKpiTooltip } from './sustain-kpi-tooltip';
import { SustainSimulationModal } from './sustain-simulation-modal';

const BPS_PER_UNIT: number = 10000;

type KpiView = 'closed' | 'simulation' | 'explain';

interface ReadyProps {
    readonly sustain: Sustain;
    readonly coverage: SustainCoverage;
}

function KpiFace({ sustain, coverage }: ReadyProps): ReactElement {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    const locale: SupportedLocale = useLocale();
    const income: string = formatWholeMoney(sustain.sustainable?.monthlyMinor ?? 0, sustain.currency, locale);
    const expense: string = formatWholeMoney(sustain.spending?.averageMinor ?? 0, sustain.currency, locale);
    return (
        <>
            <span className="text-sm font-medium text-content-muted">{t('kpi.label')}</span>
            <span className="flex flex-col gap-0.5">
                <span className="flex items-center gap-2">
                    <span className="numeric text-2xl leading-tight font-bold tracking-tight text-content">
                        {formatFloorPercent(coverage.totalBps, locale)}
                    </span>
                    <ProgressRing fraction={coverage.totalBps / BPS_PER_UNIT} />
                </span>
                <span className="text-xs text-content-subtle">{t('kpi.detail', { income, expense })}</span>
            </span>
        </>
    );
}

interface KpiDialogsProps extends ReadyProps {
    readonly view: KpiView;
    readonly onView: (view: KpiView) => void;
}

function KpiDialogs({ sustain, coverage, view, onView }: KpiDialogsProps): ReactElement | null {
    const draft: ProjectionDraft | null = useProjectionDraft(readProjection(sustain));
    const sustainable: SustainableInput | null = sustainableInput(sustain);
    const showSimulation = (): void => {
        onView('simulation');
    };
    if (view === 'explain' && sustainable !== null) {
        return (
            <SustainExplanation sustain={sustain} sustainable={sustainable} projection={draft?.shown ?? null} onClose={showSimulation} />
        );
    }
    if (view === 'closed') {
        return null;
    }
    return (
        <SustainSimulationModal
            sustain={sustain}
            coverage={coverage}
            draft={draft}
            onExplain={
                sustainable === null
                    ? null
                    : (): void => {
                          onView('explain');
                      }
            }
            onClose={(): void => {
                onView('closed');
            }}
        />
    );
}

function ReadyKpi({ sustain, coverage }: ReadyProps): ReactElement {
    const [view, setView] = useState<KpiView>('closed');
    return (
        <>
            <RichBalloon
                content={<SustainKpiTooltip sustain={sustain} coverage={coverage} />}
                suppressed={view !== 'closed'}
                onActivate={(): void => {
                    setView('simulation');
                }}
            >
                <button
                    type="button"
                    aria-haspopup="dialog"
                    className="surface-card flex flex-col gap-3 p-5 text-start transition-shadow hover:shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                    <KpiFace sustain={sustain} coverage={coverage} />
                </button>
            </RichBalloon>
            <KpiDialogs sustain={sustain} coverage={coverage} view={view} onView={setView} />
        </>
    );
}

export function SustainKpi(): ReactElement | null {
    const query: UseQueryResult<Sustain> = useSustain();
    const sustain: Sustain | undefined = query.data;
    if (sustain?.state !== 'ready' || sustain.coverage === null) {
        return null;
    }
    return <ReadyKpi sustain={sustain} coverage={sustain.coverage} />;
}
