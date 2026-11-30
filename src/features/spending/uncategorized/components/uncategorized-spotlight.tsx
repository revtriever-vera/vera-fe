import { use, useState, type ReactElement } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { SampleDataContext, type SampleDataControls } from '@/shared/lib/sample-data/sample-data-context';
import { CategoryTile } from '../../components/category-tile';
import type { MonthlySummary } from '../../types';
import { CategorizeAction } from './categorize-action';
import { GroupReviewModal } from './group-review-modal';

export interface UncategorizedSpotlightProps {
    readonly summary: MonthlySummary;
}

function AllCategorized(): ReactElement {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    return (
        <p className="flex items-center gap-2 text-sm font-semibold text-content">
            <CheckCircle2 className="size-4 shrink-0 text-positive" aria-hidden="true" />
            {t('uncategorized.allDone')}
        </p>
    );
}

function PendingSpotlight({ summary, onOpen }: UncategorizedSpotlightProps & { readonly onOpen: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const locale: SupportedLocale = useLocale();
    const amount: string = formatCurrency(summary.uncategorizedMinor, summary.currency, locale);
    return (
        <section
            aria-labelledby="uncategorized-spotlight-title"
            className="surface-card flex flex-wrap items-center justify-between gap-3 p-5"
        >
            <div className="flex min-w-0 flex-1 items-center gap-3">
                <CategoryTile category={null} size="sm" />
                <div className="flex min-w-0 flex-col gap-0.5">
                    <h2 id="uncategorized-spotlight-title" className="numeric text-base font-bold break-words">
                        {t('uncategorized.spotlightTitle', { count: summary.uncategorizedCount, amount })}
                    </h2>
                    <p className="text-sm text-content-muted">{t('uncategorized.spotlightHint')}</p>
                </div>
            </div>
            <CategorizeAction month={summary.month} onOpen={onOpen} />
        </section>
    );
}

export function UncategorizedSpotlight({ summary }: UncategorizedSpotlightProps): ReactElement | null {
    const sample: SampleDataControls | null = use(SampleDataContext);
    const [open, setOpen] = useState<boolean>(false);
    if (sample?.active === true || !summary.hasData) {
        return null;
    }
    return (
        <>
            {summary.uncategorizedCount > 0 ? (
                <PendingSpotlight
                    summary={summary}
                    onOpen={(): void => {
                        setOpen(true);
                    }}
                />
            ) : (
                <AllCategorized />
            )}
            {open ? (
                <GroupReviewModal
                    month={summary.month}
                    onClose={(): void => {
                        setOpen(false);
                    }}
                />
            ) : null}
        </>
    );
}
