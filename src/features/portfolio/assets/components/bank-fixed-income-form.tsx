import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Skeleton } from '@/shared/ui/skeleton';
import { useClasses } from '../../api/use-classes.query';
import type { AssetClassView, ClassesResponse } from '../../types';
import { useFixedIncomeForm, type FixedIncomeFormState } from '../lib/use-fixed-income-form';
import type { FixedIncomeFormInput } from '../schemas/fixed-income.schema';
import { FixedIncomeForm } from './fixed-income-form';

const FORM_ID: string = 'bank-fixed-income-form';
const MAX_ISSUER_CHARS: number = 80;

export interface BankFixedIncomeFormProps {
    readonly disabled: boolean;
    readonly onSaved: (issuer: string) => void;
}

function issuerNameOf(input: FixedIncomeFormInput): string {
    return (input.issuer?.name ?? input.name).trim().slice(0, MAX_ISSUER_CHARS);
}

function BankForm({
    classes,
    disabled,
    onSaved
}: BankFixedIncomeFormProps & { readonly classes: readonly AssetClassView[] }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const state: FixedIncomeFormState = useFixedIncomeForm({
        classes,
        initialClassId: undefined,
        onSaved: (input: FixedIncomeFormInput): void => {
            onSaved(issuerNameOf(input));
        }
    });
    return (
        <fieldset disabled={disabled} className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0">
            <FixedIncomeForm
                form={state.form}
                classes={classes}
                today={state.today}
                formId={FORM_ID}
                alertMessage={state.alertMessage}
                showClass={false}
                onIndexerChange={state.changeIndexer}
                onKindChange={state.changeKind}
                onIssuerChange={state.changeIssuer}
                onNameEdit={state.markNameTouched}
                onSubmit={(): void => {
                    void state.submit();
                }}
            />
            <div>
                <Button type="submit" form={FORM_ID} disabled={disabled || !state.canSubmit} loading={state.busy}>
                    {state.busy ? t('modal.adding') : t('modal.add')}
                </Button>
            </div>
        </fieldset>
    );
}

export function BankFixedIncomeForm({ disabled, onSaved }: BankFixedIncomeFormProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolio', undefined> = useTranslation('portfolio');
    const classes: UseQueryResult<ClassesResponse> = useClasses();
    if (classes.isError) {
        return <Alert title={t('errors.generic')} />;
    }
    if (classes.data === undefined) {
        return <Skeleton className="h-40 w-full" />;
    }
    return <BankForm classes={classes.data.data} disabled={disabled} onSaved={onSaved} />;
}
