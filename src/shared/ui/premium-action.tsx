import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { buttonVariants } from './button';

const PLAN_PARAMS: { readonly tab: string } = { tab: 'plan' };

export type LockAction = 'premium' | 'ownerOnly' | 'none';

export interface PremiumActionProps {
    readonly action: LockAction;
    readonly onClick?: () => void;
}

export function PremiumAction({ action, onClick }: PremiumActionProps): ReactElement | null {
    const { t }: UseTranslationResponse<'billing', undefined> = useTranslation('billing');
    if (action === 'none') {
        return null;
    }
    if (action === 'ownerOnly') {
        return <span className="text-sm font-semibold text-content-muted">{t('lock.askOwner')}</span>;
    }
    return (
        <Link to="/settings/$tab" params={PLAN_PARAMS} onClick={onClick} className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
            {t('lock.cta')}
        </Link>
    );
}
