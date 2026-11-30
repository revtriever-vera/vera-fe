import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatMonthName, formatMonthYear } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { EmptyState } from '@/shared/ui/empty-state';
import { PageContainer } from '@/shared/ui/page-container';
import { PageHeader } from '@/shared/ui/page-header';
import { ReviewBody, type ReviewBodyProps } from '../components/review-body';
import { MONTH_PATTERN } from '../types';

export type ReviewMonthPageProps = ReviewBodyProps;

function BackToLearn(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioReview', undefined> = useTranslation('portfolioReview');
    return (
        <Link
            to="/learn"
            className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-accent-strong underline-offset-2 hover:underline"
        >
            <ArrowLeft aria-hidden="true" className="size-4" />
            {t('post.back')}
        </Link>
    );
}

function MonthContent({ month, Narrative }: ReviewMonthPageProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioReview', undefined> = useTranslation('portfolioReview');
    const locale: SupportedLocale = useLocale();
    if (!MONTH_PATTERN.test(month)) {
        return <EmptyState title={t('post.missingTitle')} description={t('empty.missing')} />;
    }
    return (
        <>
            <p className="text-sm text-content-muted first-letter:uppercase">
                {t('post.subtitle', { month: formatMonthYear(month, locale) })}
            </p>
            <ReviewBody month={month} Narrative={Narrative} />
        </>
    );
}

export function ReviewMonthPage({ month, Narrative }: ReviewMonthPageProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioReview', undefined> = useTranslation('portfolioReview');
    const locale: SupportedLocale = useLocale();
    const title: string = MONTH_PATTERN.test(month) ? t('post.title', { month: formatMonthName(month, locale) }) : t('title');
    return (
        <PageContainer className="max-w-3xl">
            <BackToLearn />
            <PageHeader title={title} />
            <MonthContent month={month} Narrative={Narrative} />
            <p className="text-xs text-content-muted">{t('notice')}</p>
        </PageContainer>
    );
}
