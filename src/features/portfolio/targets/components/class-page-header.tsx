import type { ReactElement, ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Explain } from '@/shared/lib/explain/explain';
import { EXPLAIN_POINTS } from '@/shared/lib/explain/explain-topic.types';
import { PageHeader } from '@/shared/ui/page-header';
import { Skeleton } from '@/shared/ui/skeleton';
import { BaseCurrencySwitch } from '../../components/base-currency-switch';
import { ClassName } from '../../components/class-name';
import { HolderFilter } from '../../components/holder-filter';
import { isSystemClassKey } from '../../lib/class-icons';
import type { HolderParam } from '../../lib/holder-filter';
import { useClassDetail } from '../api/use-class-detail.query';
import type { ClassDetail } from '../types';

export interface ClassPageHeaderProps {
    readonly classId: string;
    readonly holder: HolderParam;
}

function useClassTitle(query: UseQueryResult<ClassDetail>): ReactNode {
    const { t: tc }: UseTranslationResponse<'common', undefined> = useTranslation();
    if (query.data !== undefined) {
        return <ClassName systemKey={query.data.class.systemKey} name={query.data.class.name} />;
    }
    if (query.isPending) {
        return <Skeleton className="h-6 w-40" />;
    }
    return tc('navPortfolioContribution');
}

function ClassExplain({ systemKey }: { readonly systemKey: string | null }): ReactElement | null {
    if (systemKey === null || !isSystemClassKey(systemKey)) {
        return null;
    }
    return <Explain topic={{ trigger: null, classKey: systemKey }} point={EXPLAIN_POINTS.classPage} />;
}

export function ClassPageHeader({ classId, holder }: ClassPageHeaderProps): ReactElement {
    const query: UseQueryResult<ClassDetail> = useClassDetail(classId, holder);
    return (
        <PageHeader
            title={useClassTitle(query)}
            actions={
                <>
                    <HolderFilter />
                    <ClassExplain systemKey={query.data?.class.systemKey ?? null} />
                    <BaseCurrencySwitch />
                </>
            }
        />
    );
}
