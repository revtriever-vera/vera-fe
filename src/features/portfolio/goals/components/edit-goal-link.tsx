import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { Pencil } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { cn } from '@/shared/lib/cn';
import { buttonVariants } from '@/shared/ui/button';
import { Balloon } from '@/shared/ui/tooltip';

export function EditGoalLink({ goalId, name }: { readonly goalId: string; readonly name: string }): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    const { canEdit } = useRole();
    if (!canEdit) {
        return null;
    }
    return (
        <Balloon text={t('card.editLabel')}>
            <Link
                to="/portfolio/goals"
                search={(previous: Record<string, unknown>): Record<string, unknown> => ({ ...previous, edit: goalId })}
                aria-label={t('card.edit', { name })}
                className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), '-my-1.5 size-9 px-0')}
            >
                <Pencil aria-hidden="true" className="size-4" />
            </Link>
        </Balloon>
    );
}
