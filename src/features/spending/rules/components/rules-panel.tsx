import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Modal } from '@/shared/ui/modal';
import { RulesPage } from '../pages/rules-page';

export function RulesPanel({ onClose }: { readonly onClose: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'spendingRules', undefined> = useTranslation('spendingRules');
    return (
        <Modal
            title={t('panel.title')}
            onClose={onClose}
            placement="side"
            footer={
                <Button variant="secondary" onClick={onClose}>
                    {t('panel.close')}
                </Button>
            }
        >
            <RulesPage />
        </Modal>
    );
}
