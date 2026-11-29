import { useEffect, type ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { Controller, type FieldErrors } from 'react-hook-form';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { SegmentedControl, type SegmentedOption } from '@/shared/ui/segmented-control';
import { useCatalogAsset } from '../api/use-catalog-asset.query';
import { MAX_TICKER_LENGTH, type RegisterDraft, type RegisterSpec } from '../lib/own-asset';
import { useRegisterAssetForm, type RegisterAssetForm } from '../lib/use-register-asset-form';
import type { OwnAssetFormInput } from '../schemas/own-asset.schema';
import type { CatalogAsset, CatalogAssetDetail, RegisterAssetKind } from '../types';

const FORM_ID: string = 'register-asset-form';

export interface RegisterAssetFormProps {
    readonly spec: RegisterSpec;
    readonly draft: RegisterDraft;
    readonly onPick: (asset: CatalogAsset) => void;
}

function KindChoice({ spec, state }: { readonly spec: RegisterSpec; readonly state: RegisterAssetForm }): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    if (spec.kinds.length < 2) {
        return null;
    }
    const options: readonly SegmentedOption<RegisterAssetKind>[] = spec.kinds.map(
        (kind: RegisterAssetKind): SegmentedOption<RegisterAssetKind> => ({ value: kind, label: t(`kinds.${kind}`) })
    );
    return (
        <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-content" aria-hidden="true">
                {t('register.kind')}
            </span>
            <Controller
                control={state.form.control}
                name="kind"
                render={({ field }): ReactElement => (
                    <SegmentedControl label={t('register.kind')} options={options} value={field.value} onChange={field.onChange} />
                )}
            />
        </div>
    );
}

function ConflictNotice({ assetId, onPick }: { readonly assetId: string; readonly onPick: (asset: CatalogAsset) => void }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const existing: UseQueryResult<CatalogAssetDetail> = useCatalogAsset(assetId);
    const asset: CatalogAssetDetail | undefined = existing.data;
    if (asset === undefined) {
        return (
            <Alert
                tone="caution"
                title={t('register.conflictTitle')}
                detail={existing.isError ? t('register.conflictFailed') : undefined}
            />
        );
    }
    return (
        <Alert
            tone="caution"
            title={t('register.conflictTitleWith', { symbol: asset.symbol })}
            detail={t('register.conflictDescription', { name: asset.name })}
            action={
                <Button
                    variant="secondary"
                    size="sm"
                    onClick={(): void => {
                        onPick(asset);
                    }}
                >
                    {t('register.useExisting', { symbol: asset.symbol })}
                </Button>
            }
        />
    );
}

function RegisterFields({ spec, state }: { readonly spec: RegisterSpec; readonly state: RegisterAssetForm }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const errors: FieldErrors<OwnAssetFormInput> = state.form.formState.errors;
    return (
        <>
            <Field
                label={t('register.symbol')}
                hint={t('register.symbolHint', { count: MAX_TICKER_LENGTH })}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                error={errors.symbol?.message}
                {...state.form.register('symbol')}
            />
            <Field
                label={t('register.name')}
                placeholder={t(`register.namePlaceholder.${spec.market}`)}
                autoComplete="off"
                error={errors.name?.message}
                {...state.form.register('name')}
            />
            <KindChoice spec={spec} state={state} />
        </>
    );
}

function useInitialFocus(state: RegisterAssetForm, draft: RegisterDraft): void {
    const { setFocus } = state.form;
    useEffect((): void => {
        setFocus(draft.symbol === '' ? 'symbol' : 'name');
    }, [setFocus, draft.symbol]);
}

export function RegisterAssetForm({ spec, draft, onPick }: RegisterAssetFormProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const state: RegisterAssetForm = useRegisterAssetForm({ spec, draft, onRegistered: onPick });
    useInitialFocus(state, draft);
    return (
        <form
            id={FORM_ID}
            noValidate
            aria-labelledby={`${FORM_ID}-title`}
            className="flex flex-col gap-4"
            onSubmit={(event): void => {
                event.preventDefault();
                void state.submit();
            }}
        >
            <div className="flex flex-col gap-1">
                <h3 id={`${FORM_ID}-title`} className="text-base font-bold text-content">
                    {t('register.title')}
                </h3>
                <p className="text-sm text-content-muted">{t('register.description')}</p>
            </div>
            {state.alertMessage === null ? null : <Alert title={state.alertMessage} />}
            {state.conflictId === null ? null : <ConflictNotice assetId={state.conflictId} onPick={onPick} />}
            <RegisterFields spec={spec} state={state} />
            <Button type="submit" className="self-start" loading={state.busy}>
                {state.busy ? t('register.submitting') : t('register.submit')}
            </Button>
        </form>
    );
}
