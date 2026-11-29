import { useId, type ReactElement } from 'react';
import { Info } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { IncomeBlock, IncomeRow } from '../lib/income-blocks';
import { INCOME_SHEETS } from '../types';
import { IncomePayerRow } from './income-payer-row';
import { SectionHeading, type HeadingLevel } from './section-heading';

type Translate = UseTranslationResponse<'portfolioTaxReport', undefined>['t'];

export interface IncomeBlockCardProps {
    readonly block: IncomeBlock;
    readonly level: HeadingLevel;
}

function blockTitle(t: Translate, block: IncomeBlock): string {
    if (block.code === null) {
        return t(`income.sheet.${block.sheet}`);
    }
    return t('income.blockTitle', { sheet: t(`income.sheet.${block.sheet}`), code: block.code, label: block.label });
}

function BlockNote({ block }: { readonly block: IncomeBlock }): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    if (block.sheet !== INCOME_SHEETS.exclusive) {
        return null;
    }
    return (
        <p className="flex items-start gap-1.5 px-4 text-xs text-content-muted">
            <Info className="mt-px size-3.5 shrink-0" aria-hidden="true" />
            {t('income.jcpNote')}
        </p>
    );
}

export function IncomeBlockCard({ block, level }: IncomeBlockCardProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    const titleId: string = useId();
    return (
        <li>
            <article aria-labelledby={titleId} className="surface-card flex flex-col gap-2 pt-4">
                <SectionHeading level={level} id={titleId} className="px-4 text-base font-semibold text-content">
                    {blockTitle(t, block)}
                </SectionHeading>
                <BlockNote block={block} />
                <ul className="divide-y divide-border">
                    {block.rows.map((row: IncomeRow): ReactElement => (
                        <IncomePayerRow key={row.key} row={row} code={block.code} />
                    ))}
                </ul>
            </article>
        </li>
    );
}
