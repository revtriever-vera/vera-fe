import type { ReactElement, ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Plus, Wallet } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import type { CompositionGroup, CompositionSlice, InvestmentsComposition } from '@/shared/lib/composition/composition.types';
import { Button, buttonVariants } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { FailureAlert } from '@/shared/ui/failure-alert';
import { useOverview } from '../../api/use-overview.query';
import { HolderEmpty } from '../../components/holder-empty';
import { colorTokenName, toClassColorKey } from '../../lib/class-color';
import { HOLDER_ALL, personName, type HolderParam } from '../../lib/holder-filter';
import { usePeople, type PeopleState } from '../../lib/people-context';
import { useClassLabel, type ClassLabel } from '../../lib/use-class-label';
import { useHolderParam } from '../../lib/use-holder-param';
import type { Overview, OverviewClass } from '../../types';

type OverviewT = UseTranslationResponse<'portfolioOverview', undefined>['t'];

const UNCLASSIFIED_COLOR: string = '--color-chart-unclassified';

function BigEmpty({ holder }: { readonly holder: HolderParam }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    const { canEdit } = useRole();
    if (holder !== undefined) {
        return <HolderEmpty holder={holder} />;
    }
    const action: ReactNode = canEdit ? (
        <Link to="/portfolio/get-started" className={buttonVariants()}>
            <Plus aria-hidden="true" className="size-4" />
            {t('empty.action')}
        </Link>
    ) : null;
    return (
        <EmptyState
            icon={<Wallet className="size-6" />}
            title={canEdit ? t('empty.title') : t('empty.viewerTitle')}
            description={canEdit ? t('empty.description') : t('empty.viewerDescription')}
            action={action}
        />
    );
}

function HolderLine({ holder }: { readonly holder: string }): ReactElement {
    const { t }: UseTranslationResponse<'portfolio', undefined> = useTranslation('portfolio');
    const { people }: PeopleState = usePeople();
    const name: string = holder === HOLDER_ALL ? t('holder.all') : personName(people, holder);
    return (
        <p className="flex flex-col gap-0.5 text-xs text-content-muted">
            <span className="font-semibold text-content">{t('holder.emptyTitle', { holder: name })}</span>
            <span>{t('holder.emptyDescription')}</span>
        </p>
    );
}

function SmallEmpty({ holder }: { readonly holder: HolderParam }): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    const { canEdit } = useRole();
    if (holder !== undefined) {
        return <HolderLine holder={holder} />;
    }
    if (!canEdit) {
        return null;
    }
    return (
        <Link to="/portfolio/get-started" className={buttonVariants({ variant: 'secondary', size: 'sm', className: 'self-start' })}>
            <Plus aria-hidden="true" className="size-3.5" />
            {t('composition.addInvestments')}
        </Link>
    );
}

function Failure({ error, onRetry }: { readonly error: Error; readonly onRetry: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    return (
        <div className="flex flex-col items-start gap-2">
            <FailureAlert error={error} title={t('loadError')} />
            <Button variant="secondary" size="sm" onClick={onRetry}>
                {t('retry')}
            </Button>
        </div>
    );
}

function toGroup(overview: Overview, label: ClassLabel, t: OverviewT): CompositionGroup {
    const classes: readonly CompositionSlice[] = overview.classes
        .filter((item: OverviewClass): boolean => item.valueMinor > 0)
        .map((item: OverviewClass): CompositionSlice => ({
            key: `class-${item.classId}`,
            label: label(item.systemKey, item.name),
            valueMinor: item.valueMinor,
            colorToken: colorTokenName(toClassColorKey(item.colorKey))
        }));
    const unclassified: readonly CompositionSlice[] =
        overview.unclassifiedMinor > 0
            ? [
                  {
                      key: 'unclassified',
                      label: t('composition.unclassified'),
                      valueMinor: overview.unclassifiedMinor,
                      colorToken: UNCLASSIFIED_COLOR
                  }
              ]
            : [];
    return { key: 'investments', label: t('composition.investments'), slices: [...classes, ...unclassified] };
}

export function useInvestmentsComposition(): InvestmentsComposition {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    const label: ClassLabel = useClassLabel();
    const holder: HolderParam = useHolderParam();
    const overview: UseQueryResult<Overview> = useOverview(holder);
    const data: Overview | undefined = overview.data;
    if (data === undefined) {
        const failure: ReactNode =
            overview.error === null ? null : <Failure error={overview.error} onRetry={(): void => void overview.refetch()} />;
        return { loading: overview.error === null, currency: null, group: null, footer: failure, emptyState: failure };
    }
    if (data.empty) {
        return {
            loading: false,
            currency: data.baseCurrency,
            group: null,
            footer: <SmallEmpty holder={holder} />,
            emptyState: <BigEmpty holder={holder} />
        };
    }
    return { loading: false, currency: data.baseCurrency, group: toGroup(data, label, t), footer: null, emptyState: null };
}
