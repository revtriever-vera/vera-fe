import type { ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import type { ApiError } from '@/shared/lib/api/api-error';
import { Button, buttonVariants } from '@/shared/ui/button';
import type { UncategorizedGroups } from '../../types';
import { useUncategorizedGroups } from '../api/use-uncategorized-groups.query';
import { isMissingRoute } from '../lib/group-review';

export interface CategorizeActionProps {
    readonly month: string;
    readonly onOpen: () => void;
}

export function CategorizeAction({ month, onOpen }: CategorizeActionProps): ReactElement {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const { canEdit } = useRole();
    const groups: UseQueryResult<UncategorizedGroups, ApiError> = useUncategorizedGroups(month, { enabled: canEdit });
    if (!canEdit || isMissingRoute(groups.error)) {
        return (
            <Link to="/spending/transactions" search={{ month, uncategorized: true }} className={buttonVariants({ size: 'sm' })}>
                {t('uncategorized.categorizeNow')}
            </Link>
        );
    }
    return (
        <Button size="sm" onClick={onOpen}>
            {t('uncategorized.categorizeNow')}
        </Button>
    );
}
