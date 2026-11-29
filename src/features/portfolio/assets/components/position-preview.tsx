import { Info } from 'lucide-react';
import type { TFunction } from 'i18next';
import { useEffect, type ReactElement } from 'react';
import { Controller, useWatch, type FieldErrors, type UseFormReturn } from 'react-hook-form';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useLocale } from '@/shared/lib/i18n';
import { formatCurrency } from '@/shared/lib/format/currency';
import { formatIsoDate } from '@/shared/lib/format/date';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Alert } from '@/shared/ui/alert';
import { Badge } from '@/shared/ui/badge';
import { Field } from '@/shared/ui/field';
import { ClassTile } from '../../components/class-tile';
import { toClassColorKey } from '../../lib/class-color';
import { valueSourceKey } from '../../lib/value-source';
import { useClassLabel, type ClassLabel } from '../../lib/use-class-label';
import type { AssetClassView, ValueSource } from '../../types';
import { formatCnpj } from '../lib/cnpj';
import { exposureKind, type ExposureKind } from '../lib/exposure-note';
import { formatUnitPrice } from '../lib/format-unit-price';
import { suggestedClassId } from '../lib/suggested-class';
import { usePreviewValue, type PreviewValue } from '../lib/use-preview-value';
import { TodayPriceField } from './today-price-field';
import type { PositionFormInput } from '../schemas/position.schema';
import type { CatalogAsset } from '../types';
import { ClassSelect } from './class-select';
import { HolderField } from './holder-field';
import { ValueToday } from './value-today';

export interface PositionPreviewProps {
    readonly asset: CatalogAsset;
    readonly form: UseFormReturn<PositionFormInput>;
    readonly classes: readonly AssetClassView[];
    readonly formId: string;
    readonly alertMessage: string | null;
    readonly focusQuantity?: boolean;
    readonly onSubmit: () => void;
}

const VALUE_SOURCES: ReadonlySet<string> = new Set<string>([
    'brapi',
    'finnhub',
    'twelvedata',
    'alphavantage',
    'coingecko',
    'mercadobitcoin',
    'tesouro_direto',
    'cvm',
    'curve_cdi',
    'curve_pre',
    'curve_ipca'
]);

function isValueSource(source: string): source is ValueSource {
    return VALUE_SOURCES.has(source);
}

function PreviewTitle({
    asset,
    classes,
    classId
}: {
    readonly asset: CatalogAsset;
    readonly classes: readonly AssetClassView[];
    readonly classId: string;
}): ReactElement {
    const chosen: AssetClassView | undefined = classes.find((item: AssetClassView): boolean => item.id === classId);
    const suggested: AssetClassView | undefined = classes.find(
        (item: AssetClassView): boolean => item.id === suggestedClassId(classes, asset.suggestedClassKey)
    );
    const shown: AssetClassView | undefined = chosen ?? suggested;
    return (
        <div className="flex items-center gap-3">
            <ClassTile systemKey={shown?.systemKey ?? asset.suggestedClassKey} colorKey={toClassColorKey(shown?.colorKey ?? '')} />
            <span className="flex min-w-0 flex-col">
                <b className="text-base font-bold text-content">{asset.kind === 'fund' ? formatCnpj(asset.symbol) : asset.symbol}</b>
                <span className="truncate text-sm text-content-muted">{asset.name}</span>
            </span>
        </div>
    );
}

function Pills({ asset, preview }: { readonly asset: CatalogAsset; readonly preview: PreviewValue }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const { t: tp }: UseTranslationResponse<'portfolio', undefined> = useTranslation('portfolio');
    const locale: SupportedLocale = useLocale();
    return (
        <div className="flex flex-wrap gap-2">
            <Badge>{t(`kinds.${asset.kind}`)}</Badge>
            {preview.quote === null ? null : (
                <Badge className="numeric">{formatUnitPrice(preview.quote.price, preview.quote.currency, locale)}</Badge>
            )}
            {preview.quote !== null && isValueSource(preview.quote.source) ? (
                <Badge>{tp(valueSourceKey(preview.quote.source))}</Badge>
            ) : null}
        </div>
    );
}

function legendOf(t: TFunction<'portfolioAssets'>, asset: CatalogAsset, preview: PreviewValue, locale: SupportedLocale): string {
    if (preview.asksPrice) {
        return preview.usesTypedPrice ? t('position.legendManual') : t('position.legendNoPrice');
    }
    if (asset.market === 'CVM') {
        return preview.quote === null
            ? t('position.legendQuote')
            : t('flags.grossQuote', { date: formatIsoDate(preview.quote.priceDate, locale) });
    }
    return asset.kind === 'treasury' ? t('position.legendTreasury') : t('position.legendQuote');
}

function ValueBlock({ asset, preview }: { readonly asset: CatalogAsset; readonly preview: PreviewValue }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const locale: SupportedLocale = useLocale();
    const text: string =
        preview.valueMinor === null ? t('position.valueEmpty') : formatCurrency(preview.valueMinor, preview.baseCurrency, locale);
    const legend: string = legendOf(t, asset, preview, locale);
    return (
        <>
            <ValueToday label={t('position.valueLabel')} value={text} legend={legend} />
            {preview.quote === null && !preview.asksPrice ? <p className="text-xs text-content-muted">{t('position.noPrice')}</p> : null}
            {preview.exchangeMissing ? <p className="text-xs text-content-muted">{t('position.noRate')}</p> : null}
        </>
    );
}

function ExposureNote({
    asset,
    classes
}: {
    readonly asset: CatalogAsset;
    readonly classes: readonly AssetClassView[];
}): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const classLabel: ClassLabel = useClassLabel();
    const kind: ExposureKind | null = exposureKind(asset);
    const suggested: AssetClassView | undefined = classes.find(
        (item: AssetClassView): boolean => item.id === suggestedClassId(classes, asset.suggestedClassKey)
    );
    if (kind === null || suggested === undefined) {
        return null;
    }
    return (
        <p className="flex items-start gap-2 rounded-control bg-info/10 p-3 text-xs text-content">
            <Info className="mt-px size-4 shrink-0 text-info" aria-hidden="true" />
            {t(`exposurePreview.${kind}`, { className: classLabel(suggested.systemKey, suggested.name) })}
        </p>
    );
}

function quantityHint(t: TFunction<'portfolioAssets'>, decimals: number): string {
    return decimals === 0 ? t('position.quantityHintInteger') : t('position.quantityHint', { count: decimals });
}

function classHint(t: TFunction<'portfolioAssets'>, asset: CatalogAsset): string | undefined {
    if (asset.suggestedClassKey !== null) {
        return undefined;
    }
    return asset.kind === 'fund' ? t('position.classNoSuggestionFund') : t('position.classNoSuggestion');
}

function PositionClassField({
    asset,
    form,
    classes
}: {
    readonly asset: CatalogAsset;
    readonly form: UseFormReturn<PositionFormInput>;
    readonly classes: readonly AssetClassView[];
}): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    return (
        <Controller
            control={form.control}
            name="classId"
            render={({ field }): ReactElement => (
                <ClassSelect
                    label={t('position.class')}
                    placeholder={t('position.classPlaceholder')}
                    value={field.value}
                    classes={classes}
                    error={form.formState.errors.classId?.message}
                    hint={classHint(t, asset)}
                    onChange={field.onChange}
                />
            )}
        />
    );
}

function QuantityRow({ asset, form }: { readonly asset: CatalogAsset; readonly form: UseFormReturn<PositionFormInput> }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const errors: FieldErrors<PositionFormInput> = form.formState.errors;
    return (
        <div className="grid grid-cols-1 gap-3 @sm:grid-cols-2">
            <Field
                label={t('position.quantity')}
                inputMode="decimal"
                autoComplete="off"
                hint={quantityHint(t, asset.quantityDecimals)}
                error={errors.quantity?.message}
                {...form.register('quantity')}
            />
            <Field
                label={t('position.averagePrice')}
                inputMode="decimal"
                autoComplete="off"
                error={errors.averagePrice?.message}
                {...form.register('averagePrice')}
            />
        </div>
    );
}

function PositionFields({
    asset,
    form,
    classes,
    asksPrice
}: {
    readonly asset: CatalogAsset;
    readonly form: UseFormReturn<PositionFormInput>;
    readonly classes: readonly AssetClassView[];
    readonly asksPrice: boolean;
}): ReactElement {
    return (
        <>
            <QuantityRow asset={asset} form={form} />
            {asksPrice ? <TodayPriceField form={form} /> : null}
            <PositionClassField asset={asset} form={form} classes={classes} />
            <Controller
                control={form.control}
                name="holder"
                render={({ field }): ReactElement => <HolderField value={field.value} onChange={field.onChange} />}
            />
        </>
    );
}

function useQuantityFocus(form: UseFormReturn<PositionFormInput>, assetId: string, enabled: boolean): void {
    const { setFocus } = form;
    useEffect((): void => {
        if (enabled) {
            setFocus('quantity');
        }
    }, [setFocus, assetId, enabled]);
}

export function PositionPreview({
    asset,
    form,
    classes,
    formId,
    alertMessage,
    focusQuantity = false,
    onSubmit
}: PositionPreviewProps): ReactElement {
    useQuantityFocus(form, asset.id, focusQuantity);
    const values: PositionFormInput = useWatch({ control: form.control }) as PositionFormInput;
    const preview: PreviewValue = usePreviewValue(asset, values.quantity, {
        text: values.todayPrice,
        currency: values.todayPriceCurrency
    });
    return (
        <form
            id={formId}
            noValidate
            onSubmit={(event): void => {
                event.preventDefault();
                onSubmit();
            }}
            className="@container flex flex-col gap-4"
        >
            <PreviewTitle asset={asset} classes={classes} classId={values.classId} />
            <Pills asset={asset} preview={preview} />
            {alertMessage === null ? null : <Alert title={alertMessage} />}
            <PositionFields asset={asset} form={form} classes={classes} asksPrice={preview.asksPrice} />
            <ValueBlock asset={asset} preview={preview} />
            <ExposureNote asset={asset} classes={classes} />
        </form>
    );
}
