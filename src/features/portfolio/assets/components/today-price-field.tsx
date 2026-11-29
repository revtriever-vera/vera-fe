import type { ReactElement } from 'react';
import { Controller, useWatch, type UseFormReturn } from 'react-hook-form';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Field } from '@/shared/ui/field';
import { SegmentedControl, type SegmentedOption } from '@/shared/ui/segmented-control';
import type { ManualPriceCurrency } from '../../types';
import type { PositionFormInput } from '../schemas/position.schema';

const CURRENCIES: readonly ManualPriceCurrency[] = ['USD', 'BRL'];

export interface TodayPriceFieldProps {
    readonly form: UseFormReturn<PositionFormInput>;
}

function CurrencyChoice({ form }: TodayPriceFieldProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const options: readonly SegmentedOption<ManualPriceCurrency>[] = CURRENCIES.map(
        (value: ManualPriceCurrency): SegmentedOption<ManualPriceCurrency> => ({ value, label: t(`manualPrice.currencies.${value}`) })
    );
    return (
        <Controller
            control={form.control}
            name="todayPriceCurrency"
            render={({ field }): ReactElement => (
                <SegmentedControl
                    label={t('position.todayPriceCurrency')}
                    options={options}
                    value={field.value}
                    onChange={field.onChange}
                />
            )}
        />
    );
}

export function TodayPriceField({ form }: TodayPriceFieldProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const currency: ManualPriceCurrency = useWatch({ control: form.control, name: 'todayPriceCurrency' });
    return (
        <div className="flex flex-col gap-2">
            <Field
                label={t('position.todayPrice')}
                inputMode="decimal"
                autoComplete="off"
                placeholder={t('manualPrice.pricePlaceholder')}
                hint={t('position.todayPriceHint')}
                error={form.formState.errors.todayPrice?.message}
                {...form.register('todayPrice')}
            />
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <CurrencyChoice form={form} />
                {currency === 'BRL' ? <p className="text-xs text-content-muted">{t('manualPrice.brlHint')}</p> : null}
            </div>
        </div>
    );
}
