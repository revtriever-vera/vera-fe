import { useMemo, useState } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { UseMutationResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { ApiError } from '@/shared/lib/api/api-error';
import { useRegisterAsset } from '../api/use-register-asset.mutation';
import { createOwnAssetSchema, type OwnAssetFormInput } from '../schemas/own-asset.schema';
import type { CatalogAsset, RegisterAssetBody } from '../types';
import { conflictAssetId, type RegisterDraft, type RegisterSpec } from './own-asset';
import { registerErrorMessage } from './register-error-message';

export interface RegisterAssetParams {
    readonly spec: RegisterSpec;
    readonly draft: RegisterDraft;
    readonly onRegistered: (asset: CatalogAsset) => void;
}

export interface RegisterAssetForm {
    readonly form: UseFormReturn<OwnAssetFormInput>;
    readonly busy: boolean;
    readonly alertMessage: string | null;
    readonly conflictId: string | null;
    readonly submit: () => Promise<void>;
}

function useOwnAssetForm({ spec, draft }: Pick<RegisterAssetParams, 'spec' | 'draft'>): UseFormReturn<OwnAssetFormInput> {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const schema: ReturnType<typeof createOwnAssetSchema> = useMemo(
        (): ReturnType<typeof createOwnAssetSchema> => createOwnAssetSchema(t),
        [t]
    );
    return useForm<OwnAssetFormInput>({
        resolver: zodResolver(schema),
        mode: 'onTouched',
        defaultValues: { symbol: draft.symbol, name: draft.name, kind: spec.defaultKind }
    });
}

export function useRegisterAssetForm({ spec, draft, onRegistered }: RegisterAssetParams): RegisterAssetForm {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const form: UseFormReturn<OwnAssetFormInput> = useOwnAssetForm({ spec, draft });
    const register: UseMutationResult<CatalogAsset, ApiError, RegisterAssetBody> = useRegisterAsset();
    const [alertMessage, setAlertMessage] = useState<string | null>(null);
    const [conflictId, setConflictId] = useState<string | null>(null);
    const submit: () => Promise<void> = form.handleSubmit(async (input: OwnAssetFormInput): Promise<void> => {
        setAlertMessage(null);
        setConflictId(null);
        try {
            onRegistered(await register.mutateAsync({ market: spec.market, symbol: input.symbol, name: input.name, kind: input.kind }));
        } catch (error: unknown) {
            const failure: Error = error instanceof Error ? error : new Error(String(error));
            const existing: string | null = conflictAssetId(failure);
            setConflictId(existing);
            setAlertMessage(existing === null ? registerErrorMessage(t, failure) : null);
        }
    });
    return { form, busy: register.isPending, alertMessage, conflictId, submit };
}
