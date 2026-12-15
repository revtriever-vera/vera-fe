import { useId, type ReactElement, type ReactNode } from 'react';
import { Target, Zap } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Button } from '@/shared/ui/button';
import { InfoHint } from '@/shared/ui/info-hint';
import { ContributeDialog } from '../../contribution/components/contribute-dialog';
import { formatPpMagnitudeBps } from '../../lib/format-bps';
import { HOLDER_ALL, holderKind, type HolderParam } from '../../lib/holder-filter';
import { useClassLabel, type ClassLabel } from '../../lib/use-class-label';
import { useHolderParam } from '../../lib/use-holder-param';
import { TargetsModal } from '../../targets/components/targets-modal';
import { HOLDER_KINDS, type Overview } from '../../types';
import { buildOverviewViewModel, type ClassRow } from '../lib/overview-view-model';
import { useCardDialogs, type CardDialogs } from '../lib/use-card-dialogs';
import { ClassTargetBars, sortByDistance } from './class-target-bars';
import { ClassTargetTable } from './class-target-table';
import { QualityNotice } from './quality-notice';

export interface PortfolioTargetCardProps {
    readonly overview: Overview;
    readonly info: string;
    readonly footer?: ReactNode;
    readonly suggested?: boolean;
}

type TargetState = 'none' | 'suggested' | 'defined';

const TARGET_STATE: { readonly none: 'none'; readonly suggested: 'suggested'; readonly defined: 'defined' } = {
    none: 'none',
    suggested: 'suggested',
    defined: 'defined'
};

function targetStateOf(hasTargets: boolean, suggested: boolean): TargetState {
    if (!hasTargets) {
        return TARGET_STATE.none;
    }
    return suggested ? TARGET_STATE.suggested : TARGET_STATE.defined;
}

function useStripText(row: ClassRow | undefined, state: TargetState): string {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    const locale: SupportedLocale = useLocale();
    const label: ClassLabel = useClassLabel();
    if (state === TARGET_STATE.none) {
        return t('callout.noTargets');
    }
    if (state === TARGET_STATE.suggested) {
        return t('callout.suggested');
    }
    if (row === undefined || row.deviationBps === 0) {
        return t('callout.onTarget');
    }
    const values: { readonly name: string; readonly pp: string } = {
        name: label(row.systemKey, row.name),
        pp: formatPpMagnitudeBps(row.deviationBps, locale)
    };
    return row.deviationBps < 0 ? t('callout.below', values) : t('callout.above', values);
}

interface StripProps {
    readonly row: ClassRow | undefined;
    readonly state: TargetState;
    readonly dialogs: CardDialogs;
}

function StripActions({ state, dialogs }: Omit<StripProps, 'row'>): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    const { canEdit } = useRole();
    if (!canEdit) {
        return null;
    }
    const defined: boolean = state === TARGET_STATE.defined;
    return (
        <span className="flex shrink-0 flex-wrap gap-1.5">
            <Button variant={state === TARGET_STATE.suggested ? 'primary' : 'secondary'} size="sm" onClick={dialogs.openTargets}>
                <Target aria-hidden="true" className="size-3.5" />
                {defined ? t('callout.targets') : t('block.setTarget')}
            </Button>
            {defined ? (
                <Button
                    size="sm"
                    onClick={(): void => {
                        dialogs.openContribute(null);
                    }}
                >
                    <Zap aria-hidden="true" className="size-3.5" />
                    {t('callout.action')}
                </Button>
            ) : null}
        </span>
    );
}

function DeviationStrip({ row, state, dialogs }: StripProps): ReactElement {
    const text: string = useStripText(row, state);
    return (
        <div className="flex flex-col gap-2.5 rounded-control bg-surface-muted py-2 pr-2 pl-3 text-xs text-content-muted min-[480px]:flex-row min-[480px]:items-center min-[480px]:justify-between">
            <span className="flex min-w-0 items-center gap-1.5">
                <Target aria-hidden="true" className="size-3.5 shrink-0 text-accent-strong" />
                <span>{text}</span>
            </span>
            <StripActions state={state} dialogs={dialogs} />
        </div>
    );
}

function holderForNew(holder: HolderParam): string {
    return holder !== undefined && holderKind(holder) === HOLDER_KINDS.person ? holder : HOLDER_ALL;
}

function CardDialogHost({ dialogs }: { readonly dialogs: CardDialogs }): ReactElement | null {
    const holder: HolderParam = useHolderParam();
    const { dialog } = dialogs;
    if (dialog === null) {
        return null;
    }
    if (dialog.kind === 'targets') {
        return <TargetsModal onClose={dialogs.close} />;
    }
    return (
        <ContributeDialog
            key={String(dialog.amountMinor)}
            initialAmountMinor={dialog.amountMinor}
            holder={holderForNew(holder)}
            onClose={dialogs.close}
            onContinue={dialogs.openContribute}
        />
    );
}

function CardHeading({ id, info, state }: { readonly id: string; readonly info: string; readonly state: TargetState }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    const title: string = state === TARGET_STATE.suggested ? t('block.titleSuggested') : t('block.title');
    return (
        <div className="flex items-center gap-1.5">
            <h2 id={id} className="text-base font-semibold text-content">
                {title}
            </h2>
            <InfoHint title={title} text={info} />
        </div>
    );
}

export function PortfolioTargetCard({ overview, info, footer = null, suggested = false }: PortfolioTargetCardProps): ReactElement {
    const headingId: string = useId();
    const rows: readonly ClassRow[] = sortByDistance(buildOverviewViewModel(overview).rows);
    const hasTargets: boolean = overview.classes.some((item: Overview['classes'][number]): boolean => item.targetBps > 0);
    const state: TargetState = targetStateOf(hasTargets, suggested);
    const dialogs: CardDialogs = useCardDialogs(overview.baseCurrency);
    return (
        <section aria-labelledby={headingId} className="surface-card flex min-w-0 flex-1 flex-col gap-3 p-5">
            <CardHeading id={headingId} info={info} state={state} />
            <DeviationStrip row={rows[0]} state={state} dialogs={dialogs} />
            <ClassTargetBars rows={rows} currency={overview.baseCurrency} hasTargets={hasTargets} />
            <ClassTargetTable rows={rows} currency={overview.baseCurrency} />
            <QualityNotice quality={overview.quality} />
            {footer}
            <CardDialogHost dialogs={dialogs} />
        </section>
    );
}
