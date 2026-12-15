import { ShieldCheck } from 'lucide-react';
import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useBilling } from '@/shared/lib/billing/use-billing';
import type { MessageCardProps } from './card-props';
import { CardFrame } from './card-frame';

export function AiConsentCard({ open }: MessageCardProps): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const selfHosted: boolean = useBilling().mode === 'self_hosted';
    return (
        <CardFrame open={open} className="gap-1.5">
            <h3 className="m-0 flex items-center gap-2 text-sm font-bold">
                <ShieldCheck className="size-4 shrink-0 text-content-subtle" aria-hidden="true" />
                {t('aiConsentTitle')}
            </h3>
            <p className="m-0 text-xs text-content-muted">{selfHosted ? t('aiConsentNoticeSelfHosted') : t('aiConsentNotice')}</p>
            <p className="m-0 text-xs text-content-muted">{t('aiConsentScope')}</p>
        </CardFrame>
    );
}
