import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { PageHeader } from '@/shared/ui/page-header';
import { MonthSwitcher } from '../../components/month-switcher';
import type { CutsResponse } from '../../types';
import { nextCutsMonth, previousCutsMonth } from '../lib/cuts-months';

export interface CutsHeaderProps {
    readonly cuts: CutsResponse | undefined;
    readonly onMonthChange: (month: string) => void;
}

export function CutsHeader({ cuts, onMonthChange }: CutsHeaderProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingCuts', undefined> = useTranslation('spendingCuts');
    const actions: ReactElement | null =
        cuts === undefined ? null : (
            <MonthSwitcher
                month={cuts.month}
                previousMonth={previousCutsMonth(cuts)}
                nextMonth={nextCutsMonth(cuts)}
                isPartial={cuts.isPartial}
                onChange={onMonthChange}
            />
        );
    return <PageHeader title={t('page.title')} actions={actions} />;
}
