import { useMemo } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import type { UseMutationResult } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import type { ApiError } from '@/shared/lib/api/api-error';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { portfolioErrorMessage } from '../../lib/portfolio-error-message';
import type { HoldingView, ManualPriceView } from '../../types';
import { useDeleteManualPrice, useSaveManualPrice, type SaveManualPriceInput } from '../api/use-manual-price.mutations';
import { createManualPriceSchema, type ManualPriceFormInput } from '../schemas/manual-price.schema';
import { priceDateRange, type PriceDateRange } from './manual-price';
import { parsePriceInput, toPriceInput } from './price-input';

export interface ManualPriceTarget {
    readonly holding: HoldingView;
    readonly assetId: string;
    readonly existing: ManualPriceView | undefined;
}

export interface ManualPriceForm {
    readonly form: UseFormReturn<ManualPriceFormInput>;
    readonly range: PriceDateRange;
    readonly saving: boolean;
    readonly removing: boolean;
    readonly save: (input: ManualPriceFormInput) => Promise<void>;
    readonly remove: () => Promise<void>;
}

function initialValues({ holding, existing }: ManualPriceTarget, today: string, locale: SupportedLocale): ManualPriceFormInput {
    if (existing === undefined) {
        return { price: '', currency: holding.nativeCurrency, priceDate: today };
    }
    if (existing.conversion === null) {
        return { price: toPriceInput(existing.price, locale), currency: holding.nativeCurrency, priceDate: today };
    }
    return { price: toPriceInput(existing.conversion.fromPrice, locale), currency: 'BRL', priceDate: today };
}

function asError(error: unknown): Error | null {
    return error instanceof Error ? error : null;
}

function useManualPriceSchemaForm(target: ManualPriceTarget, range: PriceDateRange): UseFormReturn<ManualPriceFormInput> {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const locale: SupportedLocale = useLocale();
    const schema: ReturnType<typeof createManualPriceSchema> = useMemo(
        (): ReturnType<typeof createManualPriceSchema> => createManualPriceSchema(t),
        [t]
    );
    return useForm<ManualPriceFormInput>({
        resolver: zodResolver(schema),
        mode: 'onTouched',
        defaultValues: initialValues(target, range.max, locale)
    });
}

type Runner = (action: () => Promise<unknown>, done: string, failed: string) => Promise<void>;

function useRunner(onClose: () => void): Runner {
    const { t }: UseTranslationResponse<'portfolio', undefined> = useTranslation('portfolio');
    const toast: ToastApi = useToast();
    return async (action: () => Promise<unknown>, done: string, failed: string): Promise<void> => {
        try {
            await action();
            toast.show({ tone: 'positive', title: done });
            onClose();
        } catch (error: unknown) {
            toast.show({ tone: 'critical', title: failed, detail: portfolioErrorMessage(t, asError(error)) });
        }
    };
}

export function useManualPriceForm(target: ManualPriceTarget, onClose: () => void): ManualPriceForm {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const range: PriceDateRange = useMemo((): PriceDateRange => priceDateRange(), []);
    const form: UseFormReturn<ManualPriceFormInput> = useManualPriceSchemaForm(target, range);
    const saveMutation: UseMutationResult<ManualPriceView, ApiError, SaveManualPriceInput> = useSaveManualPrice();
    const removeMutation: UseMutationResult<void, ApiError, string> = useDeleteManualPrice();
    const symbol: string = target.holding.symbol;
    const run: Runner = useRunner(onClose);
    return {
        form,
        range,
        saving: saveMutation.isPending,
        removing: removeMutation.isPending,
        save: (input: ManualPriceFormInput): Promise<void> =>
            run(
                (): Promise<ManualPriceView> =>
                    saveMutation.mutateAsync({
                        assetId: target.assetId,
                        body: { price: parsePriceInput(input.price), currency: input.currency, priceDate: input.priceDate ?? range.max }
                    }),
                t('manualPrice.toasts.saved', { symbol }),
                t('manualPrice.toasts.saveFailed')
            ),
        remove: (): Promise<void> =>
            run(
                (): Promise<void> => removeMutation.mutateAsync(target.assetId),
                t('manualPrice.toasts.removed', { symbol }),
                t('manualPrice.toasts.removeFailed')
            )
    };
}
