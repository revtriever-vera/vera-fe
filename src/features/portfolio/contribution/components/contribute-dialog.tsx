import type { ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Modal } from '@/shared/ui/modal';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { useClasses } from '../../api/use-classes.query';
import { useHoldings } from '../../api/use-holdings.query';
import { useOverview } from '../../api/use-overview.query';
import { usePortfolioSettings } from '../../api/use-portfolio-settings.query';
import type { ClassesResponse, HoldingsResponse, Overview, PortfolioSettings } from '../../types';
import { ContributeFlow, type ContributeData } from './contribute-flow';

export interface ContributeDialogProps {
    readonly initialAmountMinor: number | null;
    readonly holder: string;
    readonly onClose: () => void;
    readonly onContinue: (amountMinor: number) => void;
}

interface Loaded {
    readonly data: ContributeData | null;
    readonly failed: boolean;
    readonly retry: () => void;
}

interface Sources {
    readonly overview: Overview | undefined;
    readonly classes: ClassesResponse | undefined;
    readonly holdings: HoldingsResponse | undefined;
    readonly settings: PortfolioSettings | undefined;
}

function dataOf({ overview, classes, holdings, settings }: Sources): ContributeData | null {
    if (overview === undefined || classes === undefined || holdings === undefined || settings === undefined) {
        return null;
    }
    return { overview, classes: classes.data, holdings: holdings.data, baseCurrency: settings.baseCurrency };
}

function useLoaded(): Loaded {
    const overview: UseQueryResult<Overview> = useOverview();
    const classes: UseQueryResult<ClassesResponse> = useClasses();
    const holdings: UseQueryResult<HoldingsResponse> = useHoldings();
    const settings: UseQueryResult<PortfolioSettings> = usePortfolioSettings();
    const queries: readonly UseQueryResult[] = [overview, classes, holdings, settings];
    return {
        data: dataOf({ overview: overview.data, classes: classes.data, holdings: holdings.data, settings: settings.data }),
        failed: queries.some((query: UseQueryResult): boolean => query.isError),
        retry: (): void => {
            for (const query of queries) {
                if (query.isError) {
                    void query.refetch();
                }
            }
        }
    };
}

function Waiting({ loaded, onClose }: { readonly loaded: Loaded; readonly onClose: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    return (
        <Modal
            title={t('modal.title')}
            onClose={onClose}
            footer={
                <Button variant="secondary" onClick={onClose}>
                    {t('modal.close')}
                </Button>
            }
        >
            {loaded.failed ? (
                <div className="flex flex-col items-start gap-3">
                    <Alert title={t('modal.loadError')} />
                    <Button variant="secondary" onClick={loaded.retry}>
                        {t('modal.retry')}
                    </Button>
                </div>
            ) : (
                <Loading label={t('modal.loading')}>
                    <Skeleton className="h-64 w-full" />
                </Loading>
            )}
        </Modal>
    );
}

export function ContributeDialog({ initialAmountMinor, holder, onClose, onContinue }: ContributeDialogProps): ReactElement {
    const loaded: Loaded = useLoaded();
    if (loaded.data === null) {
        return <Waiting loaded={loaded} onClose={onClose} />;
    }
    return <ContributeFlow input={{ data: loaded.data, initialAmountMinor, holder, onClose, onContinue }} />;
}
