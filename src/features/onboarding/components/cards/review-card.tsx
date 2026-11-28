import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Table, type TableColumn } from '@/shared/ui/table';
import { isStatementReview, readReviewCard, type ReviewCardFields, type ReviewPosition } from '../../lib/card-fields';
import { formatReviewQuantity } from '../../lib/review-quantity';
import type { MessageCardProps } from './card-props';
import { StatementReviewCard } from './statement-review-card';

const TABLE_WIDTH: string = 'min-w-0';

function useColumns(): readonly TableColumn<ReviewPosition>[] {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const locale: SupportedLocale = useLocale();
    return [
        {
            key: 'asset',
            header: t('reviewAsset'),
            render: (row: ReviewPosition): ReactElement => (
                <span className="flex flex-col">
                    <b>{row.ticker}</b>
                    {row.name === '' || row.name === row.ticker ? null : <small className="text-content-subtle">{row.name}</small>}
                </span>
            )
        },
        {
            key: 'quantity',
            header: t('reviewQuantity'),
            align: 'right',
            render: (row: ReviewPosition): string =>
                row.quantity === null ? t('reviewNoQuantity') : formatReviewQuantity(row.quantity, locale)
        }
    ];
}

function Footnotes({ fields }: { readonly fields: ReviewCardFields }): ReactElement | null {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const hidden: number = fields.assets - fields.positions.length;
    if (hidden <= 0 && !fields.missingCost) {
        return null;
    }
    return (
        <div className="flex flex-col gap-1 text-xs text-content-subtle">
            {hidden > 0 ? <p className="m-0">{t('reviewMore', { count: hidden })}</p> : null}
            {fields.missingCost ? <p className="m-0">{t('reviewMissingCost')}</p> : null}
        </div>
    );
}

function PositionsReviewCard({ card, open }: MessageCardProps): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const fields: ReviewCardFields = readReviewCard(card);
    const columns: readonly TableColumn<ReviewPosition>[] = useColumns();
    return (
        <div className={cn('flex flex-col gap-2 text-content', !open && 'opacity-60')}>
            <Table
                label={t('reviewLabel')}
                columns={columns}
                rows={fields.positions}
                rowKey={(row: ReviewPosition): string => row.ticker}
                minWidthClass={TABLE_WIDTH}
            />
            <Footnotes fields={fields} />
        </div>
    );
}

export function ReviewCard(props: MessageCardProps): ReactElement {
    return isStatementReview(props.card) ? <StatementReviewCard {...props} /> : <PositionsReviewCard {...props} />;
}
