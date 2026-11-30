import { useId, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { FromStatementItem } from '../types';
import { SectionHeading, type HeadingLevel } from './section-heading';
import { InfoHint } from '@/shared/ui/info-hint';

export interface FromStatementsListProps {
    readonly items: readonly FromStatementItem[];
    readonly level: HeadingLevel;
}

export function FromStatementsList({ items, level }: FromStatementsListProps): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    const titleId: string = useId();
    if (items.length === 0) {
        return null;
    }
    return (
        <section aria-labelledby={titleId} className="flex flex-col gap-2">
            <div className="flex items-center gap-1.5">
                <SectionHeading level={level} id={titleId} className="text-base font-semibold text-content">
                    {t('statements.title')}
                </SectionHeading>
                <InfoHint title={t('statements.title')} text={t('statements.info')} />
            </div>
            <p className="text-sm text-content-muted">{t('statements.description')}</p>
            <ul className="surface-card divide-y divide-border">
                {items.map((item: FromStatementItem, index: number): ReactElement => (
                    <li key={`${item.reason}-${item.label}-${String(index)}`} className="flex flex-col gap-0.5 px-4 py-3">
                        <span className="text-sm font-medium text-content">{item.label}</span>
                        <span className="text-xs text-content-muted">{item.institution ?? t(`statements.reason.${item.reason}`)}</span>
                    </li>
                ))}
            </ul>
        </section>
    );
}
