import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { BrandMark } from './brand-mark';

export type BrandLogoSize = 'md' | 'lg';

const SIZES: Readonly<Record<BrandLogoSize, { readonly mark: number; readonly text: string; readonly gap: string }>> = {
    md: { mark: 34, text: 'text-[25px]', gap: 'gap-2.5' },
    lg: { mark: 52, text: 'text-[38px]', gap: 'gap-3' }
};

export function BrandLogo({ size = 'md' }: { readonly size?: BrandLogoSize }): ReactElement {
    const sizes: { readonly mark: number; readonly text: string; readonly gap: string } = SIZES[size];
    const { t }: UseTranslationResponse<'common', undefined> = useTranslation();
    return (
        <span className={cn('flex items-center', sizes.gap)}>
            <BrandMark size={sizes.mark} />
            <b className={cn('font-display leading-[0.9] font-bold tracking-[-0.045em]', sizes.text)}>{t('brandName')}</b>
        </span>
    );
}
