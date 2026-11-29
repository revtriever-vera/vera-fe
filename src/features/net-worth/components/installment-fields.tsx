import type { ReactElement } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Field } from '@/shared/ui/field';
import { MoneyInput } from '@/shared/ui/money-input';
import { NET_WORTH_INPUT_CURRENCY } from '../types';

export interface InstallmentsLeftFieldProps extends UseFormRegisterReturn {
    readonly error: string | undefined;
}

export function InstallmentsLeftField({ error, ...registered }: Readonly<InstallmentsLeftFieldProps>): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    return <Field label={t('form.installmentsLeft')} inputMode="numeric" autoComplete="off" error={error} {...registered} />;
}

export interface InstallmentMinorFieldProps {
    readonly value: number | null;
    readonly error: string | undefined;
    readonly onChange: (minor: number | null) => void;
    readonly onBlur: () => void;
}

export function InstallmentMinorField({ value, error, onChange, onBlur }: InstallmentMinorFieldProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    return (
        <MoneyInput
            label={t('form.installmentMinor')}
            currency={NET_WORTH_INPUT_CURRENCY}
            value={value}
            error={error}
            onChange={onChange}
            onBlur={onBlur}
        />
    );
}
