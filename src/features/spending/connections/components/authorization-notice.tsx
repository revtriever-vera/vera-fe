import type { ReactElement } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';

export function AuthorizationNotice(): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    return (
        <div className="flex flex-col gap-2 rounded-card border border-border bg-surface-muted p-3 text-sm text-content">
            <div className="flex items-center gap-2 font-medium text-content">
                <ShieldCheck className="size-4 shrink-0 text-accent-strong" aria-hidden="true" />
                <span>{t('connect.noticeTitle')}</span>
            </div>
            <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-xs leading-relaxed text-content-muted">
                <li>{t('connect.noticeReadOnly')}</li>
                <li>{t('connect.noticeCelcoin')}</li>
                <li>{t('connect.noticeSameTab')}</li>
            </ul>
        </div>
    );
}
