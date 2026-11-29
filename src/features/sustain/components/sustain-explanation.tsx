import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Button } from '@/shared/ui/button';
import { Modal } from '@/shared/ui/modal';
import { incomeBlock, spendingBlock, sustainableBlock, type ExplainContext, type SustainableInput } from '../lib/explain-rows';
import { projectionBlock } from '../lib/projection-rows';
import type { Sustain, SustainProjection } from '../types';
import { ExplainBlock } from './explain-block';

export interface SustainExplanationProps {
    readonly sustain: Sustain;
    readonly sustainable: SustainableInput;
    readonly projection?: SustainProjection | null;
    readonly onClose: () => void;
}

interface BlocksProps {
    readonly sustain: Sustain;
    readonly sustainable: SustainableInput;
    readonly context: ExplainContext;
    readonly projection: SustainProjection | null;
}

function ExplanationBlocks({ sustain, sustainable, context, projection }: BlocksProps): ReactElement {
    const { spending, coverage, income }: Sustain = sustain;
    return (
        <div className="flex flex-col gap-5">
            <ExplainBlock {...sustainableBlock(context, sustainable)} />
            {spending === null || coverage === null ? null : <ExplainBlock {...spendingBlock(context, spending, coverage)} />}
            {coverage === null || income === null || income.state === 'no_history' ? null : (
                <ExplainBlock {...incomeBlock(context, income)} />
            )}
            {projection === null ? null : <ExplainBlock {...projectionBlock(context, sustain, projection)} />}
            {projection === null ? null : <p className="text-xs text-content-muted">{context.t('projection.disclaimer')}</p>}
        </div>
    );
}

export function SustainExplanation({ sustain, sustainable, projection = null, onClose }: SustainExplanationProps): ReactElement {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    const locale: SupportedLocale = useLocale();
    const context: ExplainContext = { t, locale, currency: sustain.currency };
    return (
        <Modal
            title={t('explain.title')}
            description={t('explain.description')}
            onClose={onClose}
            fullOnMobile
            footer={
                <Button variant="secondary" onClick={onClose}>
                    {t('explain.close')}
                </Button>
            }
        >
            <ExplanationBlocks sustain={sustain} sustainable={sustainable} context={context} projection={projection} />
        </Modal>
    );
}
