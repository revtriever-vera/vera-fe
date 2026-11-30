import { useId, type ReactElement } from 'react';
import type { UseMutationResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import type { ApiError } from '@/shared/lib/api/api-error';
import { track } from '@/shared/lib/analytics';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Button } from '@/shared/ui/button';
import { InfoHint } from '@/shared/ui/info-hint';
import { useUpdateSpendingSettings } from '../../api/use-spending-settings.mutation';
import { formatMonthName } from '../../lib/format-month';
import { spendingErrorMessage } from '../../lib/spending-error-message';
import type { CutsResponse, SpendingSettings, UpdateSpendingSettings } from '../../types';
import { formatWhole } from '../lib/format-reais';
import type { GoalDraftControls } from '../lib/goal-draft';
import { GoalMet } from './goal-met';
import { GoalResult } from './goal-result';
import { GoalSlider } from './goal-slider';
import { ObjectivesLine } from './objectives-line';

export interface GoalCardProps {
    readonly cuts: CutsResponse;
    readonly draft: GoalDraftControls;
}

function useSaveGoal(draft: GoalDraftControls): { readonly save: () => Promise<void>; readonly pending: boolean } {
    const { t }: UseTranslationResponse<'spendingCuts', undefined> = useTranslation('spendingCuts');
    const { t: tSpending }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const toast: ToastApi = useToast();
    const update: UseMutationResult<SpendingSettings, ApiError, UpdateSpendingSettings> = useUpdateSpendingSettings();
    const save = async (): Promise<void> => {
        try {
            await update.mutateAsync({ savingsGoalBps: draft.draftBps });
            draft.reset();
            track('spending_goal_saved');
            toast.show({ tone: 'positive', title: t('goal.saved') });
        } catch (error) {
            toast.show({ tone: 'critical', title: spendingErrorMessage(tSpending, error instanceof Error ? error : null) });
        }
    };
    return { save, pending: update.isPending };
}

function SaveGoal({ draft }: { readonly draft: GoalDraftControls }): ReactElement | null {
    const { t }: UseTranslationResponse<'spendingCuts', undefined> = useTranslation('spendingCuts');
    const { save, pending } = useSaveGoal(draft);
    const { canEdit } = useRole();
    if (!draft.dirty || !canEdit) {
        return null;
    }
    return (
        <Button
            loading={pending}
            onClick={(): void => {
                void save();
            }}
        >
            {t('goal.save')}
        </Button>
    );
}

function GoalTitle({ cuts }: { readonly cuts: CutsResponse }): ReactElement {
    const { t }: UseTranslationResponse<'spendingCuts', undefined> = useTranslation('spendingCuts');
    const locale: SupportedLocale = useLocale();
    const info: string = t('goal.info', { month: formatMonthName(cuts.month, locale), income: formatWhole(cuts.incomeMinor, locale) });
    return (
        <div className="flex items-center gap-1.5">
            <h2 id="goal-card-title" className="text-base font-bold">
                {t('goal.title')}
            </h2>
            <InfoHint title={t('goal.title')} text={info} />
        </div>
    );
}

export function GoalCard({ cuts, draft }: GoalCardProps): ReactElement {
    const resultId: string = useId();
    return (
        <section aria-labelledby="goal-card-title" className="surface-card flex flex-col gap-4 p-5">
            <GoalTitle cuts={cuts} />
            <GoalSlider valueBps={draft.draftBps} onChange={draft.set} describedBy={resultId} />
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                <GoalResult cuts={cuts} id={resultId} />
                <SaveGoal draft={draft} />
            </div>
            <GoalMet cuts={cuts} />
            <ObjectivesLine cuts={cuts} draft={draft} />
        </section>
    );
}
