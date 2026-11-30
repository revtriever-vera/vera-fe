import { useEffect, type ReactElement } from 'react';
import { Controller } from 'react-hook-form';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { currencySymbol } from '@/shared/lib/format/money-input';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Alert } from '@/shared/ui/alert';
import { DateField } from '@/shared/ui/date-field';
import { Field } from '@/shared/ui/field';
import { MoneyInput } from '@/shared/ui/money-input';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { useExchangeRate } from '../../assets/api/use-exchange-rate.query';
import { useQuotes, type QuoteBook } from '../../assets/api/use-quotes.query';
import { formatQuantity } from '../../assets/lib/format-quantity';
import type { ExchangeRateView, Quote } from '../../assets/types';
import { CLASS_TILE_TONES } from '../../components/class-tile';
import type { ClassColorKey } from '../../types';
import { needsRate, type PriceContext } from '../lib/confirm-math';
import type { ContributionPick } from '../lib/use-contribution-flow';
import { useConfirmForm, type ConfirmFormParams, type ConfirmFormState } from '../lib/use-confirm-form';
import type { ContributionAnnouncer } from '../lib/use-contribution-toast';
import { useUnitSingular, useUnitWord, type UnitWord } from '../lib/use-unit-word';
import { ConfirmCalc } from './confirm-calc';

export interface ConfirmStepInput {
    readonly formId: string;
    readonly pick: ContributionPick;
    readonly classId: string;
    readonly className: string;
    readonly colorKey: ClassColorKey;
    readonly baseCurrency: string;
    readonly prefillMinor: number | null;
    readonly totalMinor: number | null;
    readonly holder: string;
    readonly announce: ContributionAnnouncer;
    readonly onBusy: (busy: boolean) => void;
    readonly onDone: () => void;
}

function usePickSubline(pick: ContributionPick, currency: string): string {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const locale: SupportedLocale = useLocale();
    const unit: UnitWord = useUnitWord();
    if (pick.heldQuantity === null) {
        return pick.name;
    }
    return t('confirm.heldSummary', {
        quantity: formatQuantity(pick.heldQuantity, pick.quantityDecimals, locale),
        unit: unit(pick.typeGroup, Number(pick.heldQuantity)),
        value: formatCurrency(pick.heldValueMinor ?? 0, currency, locale)
    });
}

function PickSummary({ props }: { readonly props: ConfirmStepInput }): ReactElement {
    const subline: string = usePickSubline(props.pick, props.baseCurrency);
    return (
        <div className="flex items-center gap-3 rounded-control border border-border px-3 py-2.5">
            <span
                aria-hidden="true"
                className={`grid size-9 shrink-0 place-items-center rounded-control text-2xs font-bold ${CLASS_TILE_TONES[props.colorKey]}`}
            >
                {props.pick.symbol.slice(0, 3).toUpperCase()}
            </span>
            <span className="flex min-w-0 flex-col text-sm">
                <b className="truncate font-bold text-content">{props.pick.symbol}</b>
                <span className="numeric truncate text-xs text-content-muted">{subline}</span>
                <span className="truncate text-xs text-content-muted">{props.className}</span>
            </span>
        </div>
    );
}

interface PriceSource {
    readonly price: string | null;
    readonly currency: string;
    readonly waiting: boolean;
}

function usePriceSource(pick: ContributionPick): PriceSource {
    const book: QuoteBook = useQuotes(pick.unitPrice === null ? [pick.assetId] : []);
    const quote: Quote | undefined = book.quotes.get(pick.assetId);
    if (pick.unitPrice !== null) {
        return { price: pick.unitPrice, currency: pick.priceCurrency ?? pick.assetCurrency, waiting: false };
    }
    const waiting: boolean = book.isLoading || (book.pending.has(pick.assetId) && !book.exhausted);
    return { price: quote?.price ?? null, currency: quote?.currency ?? pick.assetCurrency, waiting };
}

function TradeDateField({ state }: { readonly state: ConfirmFormState }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const error: string | undefined = state.form.formState.errors.tradeDate?.message;
    return (
        <Controller
            control={state.form.control}
            name="tradeDate"
            render={({ field }): ReactElement => (
                <div className="flex flex-col gap-1.5">
                    <DateField label={t('confirm.tradeDate')} value={field.value} max={state.today} onChange={field.onChange} />
                    {error === undefined ? null : (
                        <p role="alert" className="text-2xs text-critical">
                            {error}
                        </p>
                    )}
                </div>
            )}
        />
    );
}

function ConfirmFields({ state, params }: { readonly state: ConfirmFormState; readonly params: ConfirmFormParams }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const singular: (typeGroup: string) => string = useUnitSingular();
    const locale: SupportedLocale = useLocale();
    const { form } = state;
    const decimals: number = params.pick.quantityDecimals;
    return (
        <>
            <div data-autofocus>
                <MoneyInput
                    label={t('confirm.amount')}
                    value={form.watch('amount')}
                    currency={params.context.baseCurrency}
                    onChange={state.changeAmount}
                />
            </div>
            <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
                <Field
                    label={t('confirm.price', {
                        unit: singular(params.pick.typeGroup),
                        currency: currencySymbol(params.context.priceCurrency, locale)
                    })}
                    inputMode="decimal"
                    autoComplete="off"
                    error={form.formState.errors.price?.message}
                    {...form.register('price', { onChange: state.recalcFromPrice })}
                />
                <Field
                    label={t('confirm.quantity')}
                    inputMode="decimal"
                    autoComplete="off"
                    hint={decimals === 0 ? t('confirm.wholeOnly') : t('confirm.decimals', { count: decimals })}
                    error={form.formState.errors.quantity?.message}
                    {...form.register('quantity', { onChange: state.recalcFromQuantity })}
                />
            </div>
            <TradeDateField state={state} />
        </>
    );
}

function ConfirmForm({
    formId,
    params,
    onBusy
}: {
    readonly formId: string;
    readonly params: ConfirmFormParams;
    readonly onBusy: (busy: boolean) => void;
}): ReactElement {
    const state: ConfirmFormState = useConfirmForm(params);
    useEffect((): void => {
        onBusy(state.busy);
    }, [onBusy, state.busy]);
    return (
        <form
            id={formId}
            noValidate
            onSubmit={(event): void => {
                event.preventDefault();
                void state.submit();
            }}
            className="flex flex-col gap-3"
        >
            {state.alertMessage === null ? null : <Alert title={state.alertMessage} />}
            <ConfirmFields state={state} params={params} />
            <ConfirmCalc control={state.form.control} pick={params.pick} context={params.context} />
        </form>
    );
}

function RateNote({ context }: { readonly context: PriceContext }): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const locale: SupportedLocale = useLocale();
    if (!needsRate(context) || context.brlPerUsd === null) {
        return null;
    }
    const rate: string = new Intl.NumberFormat(locale, { style: 'currency', currency: 'BRL', maximumFractionDigits: 4 }).format(
        Number(context.brlPerUsd)
    );
    return (
        <p className="text-xs text-content-muted">{t('confirm.fx', { currency: currencySymbol(context.priceCurrency, locale), rate })}</p>
    );
}

function ConfirmBody({ props, source }: { readonly props: ConfirmStepInput; readonly source: PriceSource }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const needs: boolean = source.currency !== props.baseCurrency;
    const rate: UseQueryResult<ExchangeRateView> = useExchangeRate('USD', needs);
    if (source.waiting || (needs && rate.isPending)) {
        return (
            <Loading label={t('confirm.loadingPrice')}>
                <Skeleton className="h-40 w-full" />
            </Loading>
        );
    }
    if (needs && rate.data === undefined) {
        return <Alert title={t('confirm.rateMissing')} />;
    }
    const context: PriceContext = {
        priceCurrency: source.currency,
        baseCurrency: props.baseCurrency,
        brlPerUsd: rate.data?.brlPerUnit ?? null
    };
    const params: ConfirmFormParams = { ...props, price: source.price, context };
    return (
        <>
            {source.price === null ? <p className="text-xs text-caution">{t('confirm.noPrice')}</p> : null}
            <ConfirmForm formId={props.formId} params={params} onBusy={props.onBusy} />
            <RateNote context={context} />
        </>
    );
}

export interface ConfirmStepProps {
    readonly input: ConfirmStepInput;
}

export function ConfirmStep({ input }: ConfirmStepProps): ReactElement {
    const source: PriceSource = usePriceSource(input.pick);
    return (
        <div className="flex flex-col gap-4">
            <PickSummary props={input} />
            <ConfirmBody props={input} source={source} />
        </div>
    );
}
