import type { ReactElement } from 'react';
import { Check } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';

export interface ContributeFooterProps {
    readonly discarding: boolean;
    readonly closeLabel: 'close' | 'cancel';
    readonly submitFormId: string | null;
    readonly busy: boolean;
    readonly onClose: () => void;
    readonly onKeep: () => void;
    readonly onDiscard: () => void;
}

function DiscardBar({ onKeep, onDiscard }: Pick<ContributeFooterProps, 'onKeep' | 'onDiscard'>): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    return (
        <div role="alert" className="flex w-full flex-wrap items-center justify-end gap-2">
            <p className="me-auto text-sm font-semibold text-content">{t('modal.discard.question')}</p>
            <Button variant="secondary" data-discard-focus onClick={onKeep}>
                {t('modal.discard.keep')}
            </Button>
            <Button onClick={onDiscard}>{t('modal.discard.confirm')}</Button>
        </div>
    );
}

export function ContributeFooter({
    discarding,
    closeLabel,
    submitFormId,
    busy,
    onClose,
    onKeep,
    onDiscard
}: ContributeFooterProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    if (discarding) {
        return <DiscardBar onKeep={onKeep} onDiscard={onDiscard} />;
    }
    return (
        <>
            <Button variant={closeLabel === 'close' ? 'secondary' : 'ghost'} disabled={busy} onClick={onClose}>
                {closeLabel === 'close' ? t('modal.close') : t('modal.cancel')}
            </Button>
            {submitFormId === null ? null : (
                <Button type="submit" form={submitFormId} loading={busy}>
                    {busy ? null : <Check aria-hidden="true" className="size-4" />}
                    {busy ? t('modal.registering') : t('modal.register')}
                </Button>
            )}
        </>
    );
}
