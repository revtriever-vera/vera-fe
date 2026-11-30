import { Link } from '@tanstack/react-router';
import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { buttonVariants } from '@/shared/ui/button';
import { PageHeader } from '@/shared/ui/page-header';
import { AssetsStep, type AssetsStepState } from '../components/assets-step';

function StepFooter({ count }: { readonly count: number }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    return (
        <div className="flex justify-end">
            <Link to="/portfolio" className={buttonVariants({ variant: count > 0 ? 'primary' : 'ghost' })}>
                {count > 0 ? t('step.seeOverview') : t('step.skip')}
            </Link>
        </div>
    );
}

function renderFooter(state: AssetsStepState): ReactElement {
    return <StepFooter count={state.count} />;
}

export function AssetsStepPage(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    return (
        <>
            <PageHeader title={t('title')} />
            <AssetsStep footer={renderFooter} />
        </>
    );
}
