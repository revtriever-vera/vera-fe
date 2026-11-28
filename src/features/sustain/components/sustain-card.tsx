import { useId, useState, type ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { HandCoins } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { useSustain } from '../api/use-sustain.query';
import type { SustainableInput } from '../lib/explain-rows';
import { hasSample, isSustainVisible } from '../lib/sustain-view';
import type { Sustain, SustainScreen } from '../types';
import { SustainExplanation } from './sustain-explanation';
import { SustainPending } from './sustain-pending';
import { SustainReady } from './sustain-ready';

export interface SustainCardProps {
    readonly screen: SustainScreen;
}

function SustainHeader({ sample, titleId }: { readonly sample: boolean; readonly titleId: string }): ReactElement {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    return (
        <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id={titleId} className="flex items-center gap-2 text-sm font-medium text-content-muted">
                <HandCoins aria-hidden="true" className="size-4" />
                {t('title')}
            </h3>
            {sample ? <Badge tone="accent">{t('sample')}</Badge> : null}
        </div>
    );
}

function SustainBody({ sustain }: { readonly sustain: Sustain }): ReactElement {
    if (sustain.state === 'ready' && sustain.coverage !== null) {
        return <SustainReady sustain={sustain} coverage={sustain.coverage} />;
    }
    return <SustainPending sustain={sustain} />;
}

function ExplanationTrigger({ sustain, sustainable }: { readonly sustain: Sustain; readonly sustainable: SustainableInput }): ReactElement {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    const [open, setOpen] = useState<boolean>(false);
    return (
        <div>
            <Button
                variant="ghost"
                size="sm"
                className="-ms-3"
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

export function SustainCardView({ sustain }: { readonly sustain: Sustain }): ReactElement {
    const titleId: string = useId();
    const sustainable: SustainableInput | null = sustainableInput(sustain);
    return (
        <section aria-labelledby={titleId} className="surface-card flex flex-col gap-3 p-5">
            <SustainHeader sample={hasSample(sustain)} titleId={titleId} />
            <SustainBody sustain={sustain} />
            {sustainable === null ? null : <ExplanationTrigger sustain={sustain} sustainable={sustainable} />}
        </section>
    );
}

export function SustainCard({ screen }: SustainCardProps): ReactElement | null {
    const query: UseQueryResult<Sustain> = useSustain();
    if (query.data === undefined || !isSustainVisible(query.data.state, screen)) {
        return null;
    }
    return <SustainCardView sustain={query.data} />;
}
