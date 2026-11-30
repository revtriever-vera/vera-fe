import { useMemo, useState } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { z } from 'zod';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { localTodayIso } from '../../assets/lib/fixed-income-defaults';
import { isValidPrice, parsePriceInput, toPriceInput } from '../../assets/lib/price-input';
import { isDecimalText, normalizeDecimalInput } from '../../assets/lib/quantity-decimals';
import { useFailureReporter } from '../../assets/lib/use-failure-reporter';
import { createConfirmContributionSchema, type ConfirmContributionInput } from '../schemas/confirm-contribution.schema';
import { costMinor, quantityForAmount, remainderMinor, type PriceContext } from './confirm-math';
import type { ContributionPick } from './use-contribution-flow';
import type { ContributionAnnouncer } from './use-contribution-toast';
import { useSaveContribution, type SaveContribution, type SaveContributionInput } from './use-save-contribution';

export interface ConfirmFormParams {
    readonly pick: ContributionPick;
    readonly classId: string;
    readonly price: string | null;
    readonly context: PriceContext;
    readonly prefillMinor: number | null;
    readonly totalMinor: number | null;
    readonly holder: string;
    readonly announce: ContributionAnnouncer;
    readonly onDone: () => void;
}

export interface ConfirmFormState {
    readonly form: UseFormReturn<ConfirmContributionInput>;
    readonly today: string;
    readonly busy: boolean;
    readonly alertMessage: string | null;
    readonly submit: () => Promise<void>;
    readonly changeAmount: (minor: number | null) => void;
    readonly recalcFromPrice: () => void;
    readonly recalcFromQuantity: () => void;
}

function validPrice(text: string): string | null {
    const price: string = parsePriceInput(text);
    return isValidPrice(price) ? price : null;
}

function initialValues(params: ConfirmFormParams, locale: SupportedLocale, today: string): ConfirmContributionInput {
    const quantity: string | null =
        params.price === null
            ? null
            : quantityForAmount(params.prefillMinor, params.price, params.pick.quantityDecimals, params.context, locale);
    return {
        amount: params.prefillMinor,
        price: params.price === null ? '' : toPriceInput(params.price, locale),
        quantity: quantity === null ? '' : toPriceInput(quantity, locale),
        tradeDate: today
    };
}

function useRecalc(
    form: UseFormReturn<ConfirmContributionInput>,
    params: ConfirmFormParams
): Pick<ConfirmFormState, 'changeAmount' | 'recalcFromPrice' | 'recalcFromQuantity'> {
    const locale: SupportedLocale = useLocale();
    const options: { shouldValidate: boolean } = { shouldValidate: form.formState.isSubmitted };
    const quantityFrom = (amount: number | null, price: string | null): void => {
        const quantity: string | null =
            price === null ? null : quantityForAmount(amount, price, params.pick.quantityDecimals, params.context, locale);
        form.setValue('quantity', quantity === null ? '' : toPriceInput(quantity, locale), options);
    };
    return {
        changeAmount: (minor: number | null): void => {
            form.setValue('amount', minor);
            quantityFrom(minor, validPrice(form.getValues('price')));
        },
        recalcFromPrice: (): void => {
            const amount: number | null = form.getValues('amount');
            if (amount !== null) {
                quantityFrom(amount, validPrice(form.getValues('price')));
            }
        },
        recalcFromQuantity: (): void => {
            const quantity: string = normalizeDecimalInput(form.getValues('quantity'));
            const price: string | null = validPrice(form.getValues('price'));
            if (isDecimalText(quantity) && price !== null) {
                form.setValue('amount', costMinor(quantity, price, params.context));
            }
        }
    };
}

function saveInputOf(params: ConfirmFormParams, input: ConfirmContributionInput, price: string): SaveContributionInput {
    return {
        pick: params.pick,
        classId: params.classId,
        quantity: input.quantity,
        price,
        tradeDate: input.tradeDate ?? '',
        holder: params.holder
    };
}

function useConfirmSubmit(
    form: UseFormReturn<ConfirmContributionInput>,
    params: ConfirmFormParams
): Pick<ConfirmFormState, 'submit' | 'busy' | 'alertMessage'> {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const [alertMessage, setAlertMessage] = useState<string | null>(null);
    const saver: SaveContribution = useSaveContribution();
    const report: (error: Error) => void = useFailureReporter(
        {
            onQuantity: (message: string): void => {
                form.setError('quantity', { type: 'server', message });
            },
            onAlert: setAlertMessage
        },
        t('toasts.failed')
    );
    const submit: () => Promise<void> = form.handleSubmit(async (input: ConfirmContributionInput): Promise<void> => {
        const price: string = parsePriceInput(input.price);
        setAlertMessage(null);
        try {
            await saver.save(saveInputOf(params, input, price));
        } catch (error) {
            report(error as Error);
            return;
        }
        const used: number = costMinor(input.quantity, price, params.context) ?? 0;
        params.announce({
            name: params.pick.symbol,
            amountMinor: used,
            currency: params.context.baseCurrency,
            remainderMinor: remainderMinor(params.totalMinor, used)
        });
        params.onDone();
    });
    return { submit, busy: saver.busy, alertMessage };
}

export function useConfirmForm(params: ConfirmFormParams): ConfirmFormState {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const { t: ta }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const locale: SupportedLocale = useLocale();
    const decimals: number = params.pick.quantityDecimals;
    const today: string = useMemo((): string => localTodayIso(), []);
    const schema: z.ZodType<ConfirmContributionInput> = useMemo(
        (): z.ZodType<ConfirmContributionInput> => createConfirmContributionSchema(t, ta, decimals, today),
        [t, ta, decimals, today]
    );
    const form: UseFormReturn<ConfirmContributionInput> = useForm<ConfirmContributionInput>({
        resolver: zodResolver(schema),
        mode: 'onTouched',
        defaultValues: initialValues(params, locale, today)
    });
    return { form, today, ...useRecalc(form, params), ...useConfirmSubmit(form, params) };
}
