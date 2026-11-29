import type { UseMutationResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import type { ApiError } from '@/shared/lib/api/api-error';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { useSaveSustainContribution } from '../api/use-sustain-settings.mutation';
import type { SustainSettings } from '../types';
import { contributionMinor, contributionSource, MAX_CONTRIBUTION_MINOR } from './projection-view';
import { contributionErrorMessage } from './sustain-error-message';
import type { ProjectionDraft } from './use-projection-draft';

export interface ContributionActions {
    readonly canSave: boolean;
    readonly saving: boolean;
    readonly save: () => Promise<boolean>;
    readonly backToDetected: () => Promise<boolean>;
}

type Save = (minor: number | null, success: string) => Promise<boolean>;

function useSave(draft: ProjectionDraft, currency: string): { readonly run: Save; readonly saving: boolean } {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    const locale: SupportedLocale = useLocale();
    const toast: ToastApi = useToast();
    const mutation: UseMutationResult<SustainSettings, ApiError, number | null> = useSaveSustainContribution();
    const run: Save = async (minor: number | null, success: string): Promise<boolean> => {
        try {
            await mutation.mutateAsync(minor);
            draft.reset();
            toast.show({ tone: 'positive', title: success });
            return true;
        } catch (error) {
            const failure: Error = error instanceof Error ? error : new Error('contribution save failed');
            toast.show({
                tone: 'critical',
                title: contributionErrorMessage(t, failure, formatCurrency(MAX_CONTRIBUTION_MINOR, currency, locale))
            });
            return false;
        }
    };
    return { run, saving: mutation.isPending };
}

export function useContributionActions(draft: ProjectionDraft, currency: string): ContributionActions {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    const { canEdit } = useRole();
    const { run, saving } = useSave(draft, currency);
    const detected: number = draft.base.detected?.monthlyMinor ?? 0;
    const backToDetected = async (): Promise<boolean> => {
        if (canEdit && contributionSource(draft.base) === 'informed') {
            return run(null, t('projection.cleared'));
        }
        if (detected === contributionMinor(draft.base)) {
            draft.reset();
            return true;
        }
        draft.change(detected);
        return true;
    };
    return {
        canSave: canEdit && draft.candidate !== null,
        saving,
        save: async (): Promise<boolean> => (draft.candidate === null ? false : run(draft.candidate, t('projection.saved'))),
        backToDetected
    };
}

export function showsBackToDetected(draft: ProjectionDraft): boolean {
    const detected: number | undefined = draft.base.detected?.monthlyMinor;
    if (detected === undefined) {
        return false;
    }
    if (draft.touched) {
        return draft.value !== detected;
    }
    return contributionSource(draft.base) === 'informed';
}
