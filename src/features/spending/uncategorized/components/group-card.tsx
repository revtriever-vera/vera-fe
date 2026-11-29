import type { ReactElement, RefObject } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { formatIsoDate } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Button } from '@/shared/ui/button';
import { CategoryPicker } from '../../components/category-picker';
import { SignedAmount } from '../../components/signed-amount';
import type { TransactionView, UncategorizedGroup } from '../../types';
import { useFocusOnMount } from '../lib/use-focus-on-mount';

export interface GroupCardProps {
    readonly group: UncategorizedGroup;
    readonly pending: boolean;
    readonly onPick: (categoryId: string) => void;
    readonly onSkip: () => void;
}

function GroupExamples({ group }: { readonly group: UncategorizedGroup }): ReactElement {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const locale: SupportedLocale = useLocale();
    return (
        <ul
            aria-label={t('uncategorized.review.examples', { label: group.label })}
            className="flex flex-col gap-1 text-sm text-content-muted"
        >
            {group.examples.map((example: TransactionView): ReactElement => (
                <li key={example.id} className="flex items-center justify-between gap-3">
                    <span className="numeric">{formatIsoDate(example.date, locale)}</span>
                    <SignedAmount amountMinor={example.amountMinor} currency={example.currency} />
                </li>
            ))}
        </ul>
    );
}

export function GroupCard({ group, pending, onPick, onSkip }: GroupCardProps): ReactElement {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const locale: SupportedLocale = useLocale();
    const amount: string = formatCurrency(Math.abs(group.totalMinor), group.currency, locale);
    const heading: RefObject<HTMLHeadingElement | null> = useFocusOnMount<HTMLHeadingElement>();
    return (
        <section aria-labelledby="group-review-label" className="flex flex-col gap-3 rounded-card border border-border p-4">
            <div className="flex flex-col gap-0.5">
                <h3 ref={heading} id="group-review-label" tabIndex={-1} className="text-base font-bold break-words outline-none">
                    {group.label}
                </h3>
                <p className="numeric text-sm text-content-muted">{t('uncategorized.review.groupMeta', { count: group.count, amount })}</p>
            </div>
            <GroupExamples group={group} />
            <CategoryPicker
                value={null}
                onChange={(id: string | null): void => {
                    if (id !== null && !pending) {
                        onPick(id);
                    }
                }}
                direction={group.direction}
                emptyLabel={t('uncategorized.review.pick')}
                label={t('uncategorized.review.pickLabel', { label: group.label })}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-content-muted">{t('uncategorized.review.hint')}</p>
                <Button variant="ghost" size="sm" disabled={pending} onClick={onSkip}>
                    {t('uncategorized.review.skip')}
                </Button>
            </div>
        </section>
    );
}
