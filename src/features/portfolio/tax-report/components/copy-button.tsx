import type { ReactElement } from 'react';
import { Check, Copy } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { useCopy, type CopyState } from '../lib/use-copy';

export interface CopyButtonProps {
    readonly value: string;
    readonly field: string;
    readonly symbol: string;
}

export function CopyButton({ value, field, symbol }: CopyButtonProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    const { copied, copy }: CopyState = useCopy(t('copyFailed'));
    return (
        <>
            <button
                type="button"
                aria-label={t('copy', { field, symbol })}
                onClick={(): void => {
                    void copy(value);
                }}
                className={cn(
                    'inline-flex size-9 shrink-0 items-center justify-center rounded-control border transition-colors',
                    copied
                        ? 'border-positive bg-positive/10'
                        : 'border-border bg-surface text-content-muted hover:bg-surface-muted hover:text-content'
                )}
            >
                {copied ? <Check className="size-4 text-positive" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            </button>
            <span aria-live="polite" className="sr-only">
                {copied ? t('copied', { field, symbol }) : ''}
            </span>
        </>
    );
}
