import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Button } from '@/shared/ui/button';
import { Modal } from '@/shared/ui/modal';
import { formatFloorPercent } from '../lib/sustain-view';
import type { ProjectionDraft } from '../lib/use-projection-draft';
import type { Sustain, SustainCoverage } from '../types';
import { ProjectionLine } from './projection-line';

export interface SustainSimulationModalProps {
    readonly sustain: Sustain;
    readonly coverage: SustainCoverage;
    readonly draft: ProjectionDraft | null;
    readonly onExplain: (() => void) | null;
    readonly onClose: () => void;
}

function Footer({ onExplain, onClose }: Pick<SustainSimulationModalProps, 'onExplain' | 'onClose'>): ReactElement {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    return (
        <>
            {onExplain === null ? null : (
                <Button variant="secondary" onClick={onExplain}>
                    {t('explain.open')}
                </Button>
            )}
            <Button onClick={onClose}>{t('explain.close')}</Button>
        </>
    );
}

export function SustainSimulationModal({ sustain, coverage, draft, onExplain, onClose }: SustainSimulationModalProps): ReactElement {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    const locale: SupportedLocale = useLocale();
    return (
        <Modal
            title={t('title')}
            description={t('ready.headline', { percent: formatFloorPercent(coverage.totalBps, locale) })}
            onClose={onClose}
            fullOnMobile
            footer={<Footer onExplain={onExplain} onClose={onClose} />}
        >
            {draft === null ? null : <ProjectionLine draft={draft} currency={sustain.currency} />}
        </Modal>
    );
}
