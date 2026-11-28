import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Button } from '@/shared/ui/button';
import { Modal } from '@/shared/ui/modal';
import { incomeBlock, spendingBlock, sustainableBlock, type ExplainContext } from '../lib/explain-rows';
import type { Sustain } from '../types';
import { ExplainBlock } from './explain-block';

export interface SustainExplanationProps {
    readonly sustain: Sustain;
    readonly onClose: () => void;
}

function ExplanationBlocks({ sustain, context }: { readonly sustain: Sustain; readonly context: ExplainContext }): ReactElement {
    const ready: boolean = sustain.state === 'ready';
    return (
        <div className="flex flex-col gap-5">
            <ExplainBlock {...sustainableBlock(context, sustain)} />
            {ready && sustain.spending !== null ? <ExplainBlock {...spendingBlock(context, sustain, sustain.spending)} /> : null}
            {ready && sustain.income !== null && sustain.income.state !== 'no_history' ? (
                <ExplainBlock {...incomeBlock(context, sustain.income)} />
            ) : null}
        </div>
    );
}

export function SustainExplanation({ sustain, onClose }: SustainExplanationProps): ReactElement {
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
            <ExplanationBlocks sustain={sustain} context={context} />
        </Modal>
    );
}
