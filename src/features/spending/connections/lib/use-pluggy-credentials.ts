import { useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { UseMutationResult } from '@tanstack/react-query';
import { ApiError } from '@/shared/lib/api/api-error';
import { track } from '@/shared/lib/analytics';
import { spendingErrorMessage } from '../../lib/spending-error-message';
import { useSaveCredentials } from '../api/use-save-credentials.mutation';
import type { CredentialsFormInput } from '../schemas/credentials.schema';
import type { SaveCredentialsBody } from '../types';
import type { FlowAlert } from './use-credentials-flow';

export interface PluggyCredentialsFlow {
    readonly saving: boolean;
    readonly alert: FlowAlert | null;
    readonly message: string | null;
    readonly save: (input: CredentialsFormInput) => Promise<void>;
}

const PROVIDER_ALERTS: Readonly<Record<string, FlowAlert>> = {
    'connections.provider_unavailable': 'unavailable',
    'connections.provider_disabled': 'disabled'
};

const INVALID_CODE: string = 'connections.invalid_credentials';

const EMPTY_INPUT: CredentialsFormInput = { clientId: '', clientSecret: '', itemIds: '' };

function codeOf(error: unknown): string | null {
    return error instanceof ApiError ? error.problem.type : null;
}

export function usePluggyCredentials(form: UseFormReturn<CredentialsFormInput>, onSaved: () => void): PluggyCredentialsFlow {
    const { t: ts }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const mutation: UseMutationResult<unknown, ApiError, SaveCredentialsBody> = useSaveCredentials();
    const [alert, setAlert] = useState<FlowAlert | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const fail = (error: unknown): void => {
        const code: string | null = codeOf(error);
        if (code === INVALID_CODE) {
            form.setError('clientSecret', { message: t('credentials.errors.invalidCredentials') });
            form.setFocus('clientSecret');
            return;
        }
        const provider: FlowAlert | undefined = code === null ? undefined : PROVIDER_ALERTS[code];
        if (provider === undefined) {
            setMessage(spendingErrorMessage(ts, error instanceof Error ? error : new Error('unknown')));
            return;
        }
        setAlert(provider);
    };
    const save = async (input: CredentialsFormInput): Promise<void> => {
        setAlert(null);
        setMessage(null);
        try {
            await mutation.mutateAsync({ clientId: input.clientId.trim().toLowerCase(), clientSecret: input.clientSecret });
            form.reset(EMPTY_INPUT);
            track('spending_credentials_saved');
            onSaved();
        } catch (error) {
            form.resetField('clientSecret');
            fail(error);
        } finally {
            mutation.reset();
        }
    };
    return { saving: mutation.isPending || form.formState.isSubmitting, alert, message, save };
}
