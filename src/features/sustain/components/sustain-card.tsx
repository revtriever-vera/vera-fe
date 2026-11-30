import { useId, useState, type ReactElement, type ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { HandCoins } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { useSustain } from '../api/use-sustain.query';
import type { SustainableInput } from '../lib/explain-rows';
import { readProjection } from '../lib/projection-view';
import { isModuleViewShown, missingModuleOf, type SustainModule } from '../lib/sustain-module';
import { hasSample, isSustainVisible } from '../lib/sustain-view';
import { useProjectionDraft, type ProjectionDraft } from '../lib/use-projection-draft';
import type { Sustain, SustainProjection, SustainScreen } from '../types';
import { SustainExplanation } from './sustain-explanation';
import { SustainOneModule } from './sustain-one-module';
import { SustainPending } from './sustain-pending';
import { ProjectionLine } from './projection-line';
import { SustainReady } from './sustain-ready';
import { InfoHint } from '@/shared/ui/info-hint';

export interface SustainCardProps {
    readonly screen: SustainScreen;
    readonly moduleAction?: ReactNode;
}

function SustainHeader({ sample, titleId }: { readonly sample: boolean; readonly titleId: string }): ReactElement {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    return (
        <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
                <h3 id={titleId} className="flex items-center gap-2 text-sm font-medium text-content-muted">
                    <HandCoins aria-hidden="true" className="size-4" />
                    {t('title')}
                </h3>
                <InfoHint title={t('title')} text={t('info')} />
            </div>
            {sample ? <Badge tone="accent">{t('sample')}</Badge> : null}
        </div>
    );
}

interface SustainViewProps {
    readonly sustain: Sustain;
    readonly moduleAction?: ReactNode;
}

function SustainBody({ sustain, moduleAction = null }: SustainViewProps): ReactElement {
    const module: SustainModule | null = missingModuleOf(sustain.state);
    if (module !== null) {
        return <SustainOneModule sustain={sustain} module={module} action={moduleAction} />;
    }
    if (sustain.state === 'ready' && sustain.coverage !== null) {
        return <SustainReady sustain={sustain} coverage={sustain.coverage} />;
    }
    return <SustainPending sustain={sustain} />;
}

interface ExplanationTriggerProps {
    readonly sustain: Sustain;
    readonly sustainable: SustainableInput;
    readonly projection: SustainProjection | null;
}

function ExplanationTrigger({ sustain, sustainable, projection }: ExplanationTriggerProps): ReactElement {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    const [open, setOpen] = useState<boolean>(false);
    return (
        <div>
            <Button
                variant="secondary"
                size="sm"
                onClick={(): void => {
                    setOpen(true);
                }}
            >
                {t('explain.open')}
            </Button>
            {open ? (
                <SustainExplanation
                    sustain={sustain}
                    sustainable={sustainable}
                    projection={projection}
                    onClose={(): void => {
                        setOpen(false);
                    }}
                />
            ) : null}
        </div>
    );
}

function sustainableInput(sustain: Sustain): SustainableInput | null {
    if (sustain.portfolio === null || sustain.sustainable === null) {
        return null;
    }
    return { rateBps: sustain.rateBps, portfolio: sustain.portfolio, monthlyMinor: sustain.sustainable.monthlyMinor };
}

export function SustainCardView({ sustain, moduleAction }: SustainViewProps): ReactElement {
    const titleId: string = useId();
    const sustainable: SustainableInput | null = sustainableInput(sustain);
    const projection: ProjectionDraft | null = useProjectionDraft(sustain.state === 'ready' ? readProjection(sustain) : null);
    return (
        <section aria-labelledby={titleId} className="surface-card flex flex-col gap-3 p-5">
            <SustainHeader sample={hasSample(sustain)} titleId={titleId} />
            <SustainBody sustain={sustain} moduleAction={moduleAction} />
            {projection === null ? null : <ProjectionLine draft={projection} currency={sustain.currency} />}
            {sustainable === null ? null : (
                <ExplanationTrigger sustain={sustain} sustainable={sustainable} projection={projection?.shown ?? null} />
            )}
        </section>
    );
}

export function SustainCard({ screen, moduleAction }: SustainCardProps): ReactElement | null {
    const query: UseQueryResult<Sustain> = useSustain();
    if (query.data === undefined || !isSustainVisible(query.data.state, screen) || !isModuleViewShown(query.data)) {
        return null;
    }
    return <SustainCardView sustain={query.data} moduleAction={moduleAction} />;
}
