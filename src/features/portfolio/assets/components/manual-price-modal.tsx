import { ImageUp } from 'lucide-react';
import type { ReactElement } from 'react';
import { Controller, useWatch } from 'react-hook-form';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { requestAssistantAttachment } from '@/shared/lib/assistant-attachment-request';
import { Button } from '@/shared/ui/button';
import { DateField } from '@/shared/ui/date-field';
import { Field } from '@/shared/ui/field';
import { Modal } from '@/shared/ui/modal';
import { SegmentedControl, type SegmentedOption } from '@/shared/ui/segmented-control';
import type { ManualPriceCurrency } from '../../types';
import { isManualPrice, priceCurrencies } from '../lib/manual-price';
import { useManualPriceForm, type ManualPriceForm, type ManualPriceTarget } from '../lib/use-manual-price-form';

const FORM_ID: string = 'manual-price-form';

export interface ManualPriceModalProps {
    readonly target: ManualPriceTarget;
    readonly onClose: () => void;
}

interface FieldsProps {
    readonly target: ManualPriceTarget;
    readonly state: ManualPriceForm;
}

function CurrencyChoice({ target, state }: FieldsProps): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const choices: readonly ManualPriceCurrency[] = priceCurrencies(target.holding);
    const currency: ManualPriceCurrency = useWatch({ control: state.form.control, name: 'currency' });
    if (choices.length < 2) {
        return null;
    }
    const options: readonly SegmentedOption<ManualPriceCurrency>[] = choices.map(
        (value: ManualPriceCurrency): SegmentedOption<ManualPriceCurrency> => ({ value, label: t(`manualPrice.currencies.${value}`) })
    );
    return (
        <div className="flex flex-col gap-1.5">
            <Controller
                control={state.form.control}
                name="currency"
                render={({ field }): ReactElement => (
                    <SegmentedControl label={t('manualPrice.currency')} options={options} value={field.value} onChange={field.onChange} />
                )}
            />
            {currency === 'BRL' ? <p className="text-xs text-content-muted">{t('manualPrice.brlHint')}</p> : null}
        </div>
    );
}

function PriceDate({ state }: { readonly state: ManualPriceForm }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    return (
        <Controller
            control={state.form.control}
            name="priceDate"
            render={({ field }): ReactElement => (
                <DateField
                    label={t('manualPrice.date')}
                    value={field.value}
                    min={state.range.min}
                    max={state.range.max}
                    onChange={field.onChange}
                />
            )}
        />
    );
}

function PriceFields({ target, state, onClose }: FieldsProps & { readonly onClose: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    return (
        <form
            id={FORM_ID}
            noValidate
            className="flex flex-col gap-4"
            onSubmit={(event): void => {
                void state.form.handleSubmit(state.save)(event);
            }}
        >
            <Field
                label={t('manualPrice.price')}
                inputMode="decimal"
                autoComplete="off"
                placeholder={t('manualPrice.pricePlaceholder')}
                error={state.form.formState.errors.price?.message}
                {...state.form.register('price')}
            />
            <CurrencyChoice target={target} state={state} />
            <PriceDate state={state} />
            <ScreenshotShortcut
                onPick={(): void => {
                    onClose();
                    requestAssistantAttachment();
                }}
            />
        </form>
    );
}

function ScreenshotShortcut({ onPick }: { readonly onPick: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    return (
        <Button type="button" variant="ghost" size="sm" className="self-start" onClick={onPick}>
            <ImageUp className="size-4" aria-hidden="true" />
            {t('manualPrice.screenshot')}
        </Button>
    );
}

function Footer({ target, state, onClose }: FieldsProps & { readonly onClose: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const canRemove: boolean = target.existing !== undefined || isManualPrice(target.holding);
    const busy: boolean = state.saving || state.removing;
    return (
        <>
            {canRemove ? (
                <Button
                    variant="ghost"
                    className="mr-auto text-critical"
                    loading={state.removing}
                    disabled={busy}
                    onClick={(): void => {
                        void state.remove();
                    }}
                >
                    {state.removing ? t('manualPrice.removing') : t('manualPrice.remove')}
                </Button>
            ) : null}
            <Button variant="ghost" disabled={busy} onClick={onClose}>
                {t('manualPrice.cancel')}
            </Button>
            <Button type="submit" form={FORM_ID} loading={state.saving} disabled={state.removing}>
                {state.saving ? t('manualPrice.saving') : t('manualPrice.save')}
            </Button>
        </>
    );
}

export function ManualPriceModal({ target, onClose }: ManualPriceModalProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const state: ManualPriceForm = useManualPriceForm(target, onClose);
    return (
        <Modal
            title={t('manualPrice.title', { symbol: target.holding.symbol })}
            description={t('manualPrice.description')}
            onClose={onClose}
            footer={<Footer target={target} state={state} onClose={onClose} />}
        >
            <PriceFields target={target} state={state} onClose={onClose} />
        </Modal>
    );
}
