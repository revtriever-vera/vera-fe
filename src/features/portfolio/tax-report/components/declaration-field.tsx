import type { ReactElement, ReactNode } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { TriangleAlert } from 'lucide-react';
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
    readonly stacked?: boolean;
    readonly unverified?: boolean;
}

function UnverifiedMark(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    return (
        <span className="flex items-center gap-1 text-xs text-caution">
            <TriangleAlert className="size-3 shrink-0" aria-hidden="true" />
            {t('unverified')}
        </span>
    );
}

export function DeclarationField({
    label,
    symbol,
    value,
    hint,
    wide = false,
    stacked = false,
    unverified = false
}: DeclarationFieldProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    return (
        <div className={cn('flex min-w-0 flex-col gap-1', wide && 'col-span-2', stacked && 'col-span-2 min-[420px]:col-span-1')}>
            <dt className="text-xs text-content-muted">{label}</dt>
            <dd className="flex min-h-9 items-start justify-between gap-2">
                {value === null ? (
                    <span className="self-center text-sm text-content-muted italic">{t('fromStatement')}</span>
                ) : (
                    <>
                        <span className="min-w-0 self-center text-sm break-words text-content">
                            {value.shown}
                            {hint === undefined ? null : <span className="block text-xs text-content-muted">{hint}</span>}
                            {unverified ? <UnverifiedMark /> : null}
                        </span>
                        <CopyButton value={value.copied} field={label} symbol={symbol} />
                    </>
                )}
            </dd>
        </div>
    );
}
