import type { ChangeEvent, ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import type { UseQueryResult } from '@tanstack/react-query';
import { Controller, type UseFormReturn } from 'react-hook-form';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Field } from '@/shared/ui/field';
import { Skeleton } from '@/shared/ui/skeleton';
import { formatShareBps } from '../../lib/format-bps';
import type { HoldingView, HoldingsResponse } from '../../types';
import { freeBpsOf, holdingKey } from '../lib/goal-holdings';
import type { GoalFormInput } from '../schemas/goal.schema';

export interface GoalHoldingsFieldProps {
    readonly form: UseFormReturn<GoalFormInput>;
    readonly usedBps: ReadonlyMap<string, number>;
    readonly holdings: UseQueryResult<HoldingsResponse>;
    readonly only?: readonly HoldingView[];
}

interface RowProps {
    readonly holding: HoldingView;
    readonly value: string;
    readonly freeBps: number;
    readonly error: string | undefined;
    readonly onChange: (text: string) => void;
}

function HoldingRow({ holding, value, freeBps, error, onChange }: RowProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    const locale: SupportedLocale = useLocale();
    const label: string = holding.symbol === holding.name ? holding.name : `${holding.symbol} · ${holding.name}`;
    return (
        <li>
            <Field
                id={`goal-share-${holdingKey(holding.kind, holding.id)}`}
                label={t('form.holdings.rowLabel', { name: label })}
                value={value}
                inputMode="decimal"
                autoComplete="off"
                placeholder={t('form.holdings.sharePlaceholder')}
                hint={t('form.holdings.free', { free: formatShareBps(freeBps, locale, 0) })}
                error={error}
                disabled={freeBps === 0 && value === ''}
                onChange={(event: ChangeEvent<HTMLInputElement>): void => {
                    onChange(event.target.value);
                }}
            />
        </li>
    );
}

function HoldingsEmpty(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    return (
        <p className="text-sm text-content-muted">
            {t('form.holdings.empty')}{' '}
            <Link to="/portfolio/assets" className="font-semibold text-accent-strong underline">
                {t('form.holdings.addAssets')}
            </Link>
        </p>
    );
}

function HoldingsList({
    form,
    usedBps,
    list
}: Pick<GoalHoldingsFieldProps, 'form' | 'usedBps'> & { readonly list: readonly HoldingView[] }): ReactElement {
    return (
        <Controller
            control={form.control}
            name="shares"
            render={({ field }): ReactElement => (
                <ul className="flex flex-col gap-3">
                    {list.map((holding: HoldingView): ReactElement => {
                        const key: string = holdingKey(holding.kind, holding.id);
                        return (
                            <HoldingRow
                                key={key}
                                holding={holding}
                                value={field.value[key] ?? ''}
                                freeBps={freeBpsOf(usedBps, key)}
                                error={form.formState.errors.shares?.[key]?.message}
                                onChange={(text: string): void => {
                                    field.onChange({ ...field.value, [key]: text });
                                }}
                            />
                        );
                    })}
                </ul>
            )}
        />
    );
}

export function GoalHoldingsField({ form, usedBps, holdings, only }: GoalHoldingsFieldProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    if (holdings.data === undefined) {
        return holdings.isError ? (
            <p role="alert" className="text-sm text-critical">
                {t('form.holdings.loadError')}
            </p>
        ) : (
            <Skeleton className="h-16 w-full" />
        );
    }
    const list: readonly HoldingView[] = only ?? holdings.data.data;
    return list.length === 0 ? <HoldingsEmpty /> : <HoldingsList form={form} usedBps={usedBps} list={list} />;
}
