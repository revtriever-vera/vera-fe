import type { ReactElement } from 'react';
import type { UseMutationResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import type { ApiError } from '@/shared/lib/api/api-error';
import { track } from '@/shared/lib/analytics';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Button } from '@/shared/ui/button';
import { useUpdateSpendingSettings } from '../../api/use-spending-settings.mutation';
import { formatRateBps } from '../../lib/format-bps';
import { spendingErrorMessage } from '../../lib/spending-error-message';
import type { CutsResponse, SpendingSettings, UpdateSpendingSettings } from '../../types';
import { formatWhole } from '../lib/format-reais';
import type { GoalDraftControls } from '../lib/goal-draft';

export interface ObjectivesLineProps {
    readonly cuts: CutsResponse;
    readonly draft: GoalDraftControls;
}

const BPS_BASE: number = 10000;

function isCapped(cuts: CutsResponse, bps: number): boolean {
    return cuts.objectives.monthlyNeededMinor * BPS_BASE > bps * cuts.incomeMinor;
}

function useAdoptGoal(
    draft: GoalDraftControls,
    capped: boolean
): { readonly adopt: (bps: number) => Promise<void>; readonly pending: boolean } {
    const { t }: UseTranslationResponse<'spendingCuts', undefined> = useTranslation('spendingCuts');
    const { t: tSpending }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const locale: SupportedLocale = useLocale();
    const toast: ToastApi = useToast();
    const update: UseMutationResult<SpendingSettings, ApiError, UpdateSpendingSettings> = useUpdateSpendingSettings();
    const adopt = async (bps: number): Promise<void> => {
        try {
            await update.mutateAsync({ savingsGoalBps: bps });
            draft.reset();
            track('spending_goal_from_objectives');
            toast.show({
                tone: 'positive',
                title: capped ? t('objectives.savedCapped', { rate: formatRateBps(bps, locale) }) : t('objectives.saved')
            });
        } catch (error) {
            toast.show({ tone: 'critical', title: spendingErrorMessage(tSpending, error instanceof Error ? error : null) });
        }
    };
    return { adopt, pending: update.isPending };
}

function AdoptButton({ cuts, draft, bps }: ObjectivesLineProps & { readonly bps: number }): ReactElement {
    const { t }: UseTranslationResponse<'spendingCuts', undefined> = useTranslation('spendingCuts');
    const locale: SupportedLocale = useLocale();
    const capped: boolean = isCapped(cuts, bps);
    const { adopt, pending } = useAdoptGoal(draft, capped);
    const label: string = capped
        ? t('objectives.adoptCapped', {
              amount: formatWhole(Math.round((cuts.incomeMinor * bps) / BPS_BASE), locale),
              rate: formatRateBps(bps, locale)
          })
        : t('objectives.adopt', { amount: formatWhole(cuts.objectives.monthlyNeededMinor, locale) });
    return (
        <Button
            variant="secondary"
            size="sm"
            loading={pending}
            onClick={(): void => {
                void adopt(bps);
            }}
        >
            {label}
        </Button>
    );
}

export function ObjectivesLine({ cuts, draft }: ObjectivesLineProps): ReactElement | null {
    const { t }: UseTranslationResponse<'spendingCuts', undefined> = useTranslation('spendingCuts');
    const locale: SupportedLocale = useLocale();
    const { canEdit } = useRole();
    const bps: number | null = cuts.objectives.asGoalBps;
    if (cuts.objectives.monthlyNeededMinor <= 0) {
        return null;
    }
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <p className="numeric text-sm text-content-muted">
                {t('objectives.line', { amount: formatWhole(cuts.objectives.monthlyNeededMinor, locale) })}
            </p>
            {canEdit && bps !== null && bps !== draft.savedBps ? <AdoptButton cuts={cuts} draft={draft} bps={bps} /> : null}
        </div>
    );
}
