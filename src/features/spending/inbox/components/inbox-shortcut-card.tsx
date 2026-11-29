import { useId, type ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { Mail } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { buttonVariants } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { useInboxAvailability } from '../lib/use-inbox-availability';

export function InboxShortcutCard(): ReactElement | null {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const available: boolean = useInboxAvailability();
    const titleId: string = useId();
    if (!available) {
        return null;
    }
    return (
        <Card className="flex flex-col gap-3" role="region" aria-labelledby={titleId}>
            <h2 id={titleId} className="flex items-center gap-2 text-base font-semibold text-content">
                <Mail className="size-4 text-content-muted" aria-hidden="true" />
                {t('shortcut.title')}
            </h2>
            <p className="text-sm text-content-muted">{t('shortcut.description')}</p>
            <div>
                <Link to="/spending/inbox" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
                    {t('shortcut.open')}
                </Link>
            </div>
        </Card>
    );
}
