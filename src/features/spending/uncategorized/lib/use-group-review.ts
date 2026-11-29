import { useState } from 'react';
import type { UseMutationResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { track } from '@/shared/lib/analytics';
import type { ApiError } from '@/shared/lib/api/api-error';
import { spendingErrorMessage } from '../../lib/spending-error-message';
import { useDeleteRule } from '../../rules/api/use-delete-rule.mutation';
import type { CategorizeGroupBody, CategorizeGroupResult, Recategorized, UncategorizedGroup } from '../../types';
import { useCategorizeGroup } from '../api/use-categorize-group.mutation';
import { groupId, isNewRule } from './group-review';

export interface ReviewOutcome {
    readonly label: string;
    readonly count: number;
    readonly ruleId: string | null;
    readonly undone: boolean;
}

export interface GroupReview {
    readonly skipped: ReadonlySet<string>;
    readonly outcome: ReviewOutcome | null;
    readonly pending: boolean;
    readonly apply: (group: UncategorizedGroup, categoryId: string) => void;
    readonly skip: (group: UncategorizedGroup) => void;
    readonly reviewSkipped: () => void;
    readonly undo: () => void;
}

function bodyOf(group: UncategorizedGroup, categoryId: string): CategorizeGroupBody {
    return { scope: group.scope, key: group.key, direction: group.direction, categoryId };
}

function useFailure(): (error: Error) => void {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const toast: ToastApi = useToast();
    return (error: Error): void => {
        toast.show({ tone: 'critical', title: spendingErrorMessage(t, error) });
    };
}

type OutcomeSetter = (outcome: ReviewOutcome | null) => void;

interface Actions {
    readonly pending: boolean;
    readonly apply: (group: UncategorizedGroup, categoryId: string) => void;
    readonly undo: (outcome: ReviewOutcome | null) => void;
}

function useActions(setOutcome: OutcomeSetter): Actions {
    const categorize: UseMutationResult<CategorizeGroupResult, ApiError, CategorizeGroupBody> = useCategorizeGroup();
    const removeRule: UseMutationResult<Recategorized, ApiError, string> = useDeleteRule();
    const fail: (error: Error) => void = useFailure();
    return {
        pending: categorize.isPending || removeRule.isPending,
        apply: (group: UncategorizedGroup, categoryId: string): void => {
            categorize.mutate(bodyOf(group, categoryId), {
                onSuccess: (result: CategorizeGroupResult): void => {
                    track('spending_group_categorized', { scope: group.scope, count: result.recategorized });
                    const ruleId: string | null = isNewRule(result) ? result.rule.id : null;
                    setOutcome({ label: group.label, count: result.recategorized, ruleId, undone: false });
                },
                onError: fail
            });
        },
        undo: (outcome: ReviewOutcome | null): void => {
            if (outcome?.ruleId === undefined || outcome.ruleId === null) {
                return;
            }
            removeRule.mutate(outcome.ruleId, {
                onSuccess: (): void => {
                    setOutcome({ ...outcome, ruleId: null, undone: true });
                },
                onError: fail
            });
        }
    };
}

export function useGroupReview(): GroupReview {
    const [skipped, setSkipped] = useState<ReadonlySet<string>>(new Set<string>());
    const [outcome, setOutcome] = useState<ReviewOutcome | null>(null);
    const actions: Actions = useActions(setOutcome);
    return {
        skipped,
        outcome,
        pending: actions.pending,
        apply: actions.apply,
        skip: (group: UncategorizedGroup): void => {
            setSkipped((current: ReadonlySet<string>): ReadonlySet<string> => new Set([...current, groupId(group)]));
        },
        reviewSkipped: (): void => {
            setSkipped(new Set<string>());
        },
        undo: (): void => {
            actions.undo(outcome);
        }
    };
}
