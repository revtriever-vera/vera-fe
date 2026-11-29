import type { ReactElement } from 'react';
import { LineChart } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { formatMonthYear } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { EmptyState } from '@/shared/ui/empty-state';
import { ImportOperationsButton } from '../../imports/components/import-operations-button';
import type { EvolutionFormat } from '../lib/use-evolution-format';
import type { Evolution } from '../types';

export function EvolutionEmpty(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const { canEdit } = useRole();
    return (
        <EmptyState
            icon={<LineChart className="size-6" />}
            title={t('empty.title')}
            description={canEdit ? t('empty.description') : t('empty.viewerDescription')}
            action={canEdit ? <ImportOperationsButton /> : undefined}
        />
    );
}

export interface EvolutionBuildingProps {
    readonly firstContribution: Evolution['firstContribution'];
    readonly format: EvolutionFormat;
}

export function EvolutionBuilding({ firstContribution, format }: EvolutionBuildingProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const locale: SupportedLocale = useLocale();
    return (
        <section className="surface-card flex flex-col gap-2 p-5">
            <output className="flex items-center gap-2 text-base font-semibold">
                <LineChart aria-hidden="true" className="size-5 animate-pulse text-accent-strong motion-reduce:animate-none" />
                {t('building.title')}
            </output>
            {firstContribution === null ? null : (
                <p className="text-lg text-content">
                    {t('building.contributions', {
                        month: formatMonthYear(firstContribution.month, locale),
                        total: format.money(firstContribution.totalMinor)
                    })}
                </p>
            )}
            <p className="text-sm text-content-muted">{t('building.hint')}</p>
        </section>
    );
}
