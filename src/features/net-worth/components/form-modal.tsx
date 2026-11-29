import type { ReactElement, ReactNode } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Modal } from '@/shared/ui/modal';

export interface FormModalProps {
    readonly formId: string;
    readonly title: string;
    readonly busy: boolean;
    readonly submitLabel?: string;
    readonly onClose: () => void;
    readonly onSubmit: () => Promise<void>;
    readonly children: ReactNode;
}

export function FormModal({ formId, title, busy, submitLabel, onClose, onSubmit, children }: FormModalProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    return (
        <Modal
            title={title}
            onClose={onClose}
            footer={
                <>
                    <Button variant="ghost" onClick={onClose}>
                        {t('form.cancel')}
                    </Button>
                    <Button type="submit" form={formId} loading={busy}>
                        {busy ? t('form.saving') : (submitLabel ?? t('form.save'))}
                    </Button>
                </>
            }
        >
            <form
                id={formId}
                noValidate
                className="flex flex-col gap-4"
                onSubmit={(event): void => {
                    event.preventDefault();
                    void onSubmit();
                }}
            >
                {children}
            </form>
        </Modal>
    );
}
