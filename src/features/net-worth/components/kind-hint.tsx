import type { ReactElement } from 'react';
import { ExternalLink } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { FIPE_PUBLIC_URL } from '../content/kind-sources';
import { NET_WORTH_KIND, type NetWorthKind } from '../types';

export function KindHint({ kind }: { readonly kind: NetWorthKind }): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    return (
        <span className="flex flex-col gap-1">
            <span>{t(`hints.${kind}`)}</span>
            {kind === NET_WORTH_KIND.vehicle ? (
                <a
                    href={FIPE_PUBLIC_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-6 items-center gap-1 self-start font-semibold text-accent-strong underline-offset-4 hover:underline"
                >
                    {t('fipeLink')}
                    <ExternalLink aria-hidden="true" className="size-3" />
                </a>
            ) : null}
        </span>
    );
}
