import type { ReactElement, ReactNode } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { CopyButton } from './copy-button';

export interface DeclarationValue {
    readonly shown: ReactNode;
    readonly copied: string;
}

export interface DeclarationFieldProps {
    readonly label: string;
    readonly symbol: string;
    readonly value: DeclarationValue | null;
    readonly hint?: string;
    readonly wide?: boolean;
}

export function DeclarationField({ label, symbol, value, hint, wide = false }: DeclarationFieldProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    return (
        <div className={cn('flex min-w-0 flex-col gap-1', wide && 'col-span-2')}>
            <dt className="text-xs text-content-muted">{label}</dt>
            <dd className="flex min-h-9 items-start justify-between gap-2">
                {value === null ? (
                    <span className="self-center text-sm text-content-subtle italic">{t('fromStatement')}</span>
                ) : (
                    <>
                        <span className="min-w-0 self-center text-sm break-words text-content">
                            {value.shown}
                            {hint === undefined ? null : <span className="block text-xs text-content-muted">{hint}</span>}
                        </span>
                        <CopyButton value={value.copied} field={label} symbol={symbol} />
                    </>
                )}
            </dd>
        </div>
    );
}
