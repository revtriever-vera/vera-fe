import { useEffect, useRef, type ReactElement, type RefObject } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Modal } from '@/shared/ui/modal';
import { InstitutionAvatar } from '../../components/institution-avatar';
import type { ConnectionView } from '../../types';
import type { ReauthorizeCallOptions } from '../lib/use-reauthorize-flow';
import { AuthorizationNotice } from './authorization-notice';

export interface ReauthorizeModalProps {
    readonly connection: ConnectionView;
    readonly pending: boolean;
    readonly onConfirm: (connection: ConnectionView, options: ReauthorizeCallOptions) => void;
    readonly onClose: () => void;
}

function ReauthorizeFooter({
    pending,
    onClose,
    onConfirm
}: {
    readonly pending: boolean;
    readonly onClose: () => void;
    readonly onConfirm: () => void;
}): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    return (
        <>
            <Button type="button" variant="ghost" onClick={onClose}>
                {t('connect.cancel')}
            </Button>
            <Button type="button" loading={pending} onClick={onConfirm}>
                {pending ? t('banks.reauthorizing') : t('connect.submit')}
            </Button>
        </>
    );
}

export function ReauthorizeModal({ connection, pending, onConfirm, onClose }: ReauthorizeModalProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const closedRef: RefObject<boolean> = useRef<boolean>(false);
    const bank: string = connection.connectorName ?? t('banks.unknownBank');

    useEffect((): (() => void) => {
        closedRef.current = false;
        return (): void => {
            closedRef.current = true;
        };
    }, []);

    const handleClose = (): void => {
        closedRef.current = true;
        onClose();
    };
    const handleConfirm = (): void => {
        onConfirm(connection, { isDiscarded: (): boolean => closedRef.current, onFinished: handleClose });
    };

    return (
        <Modal
            title={t('connect.reauthorize.title', { bank })}
            description={t('connect.reauthorize.description')}
            onClose={handleClose}
            footer={<ReauthorizeFooter pending={pending} onClose={handleClose} onConfirm={handleConfirm} />}
        >
            <div className="flex flex-col gap-4">
                <div className="flex items-center gap-3 rounded-control border border-border bg-surface-muted px-3 py-2">
                    <InstitutionAvatar name={connection.connectorName} logoUrl={connection.institutionLogoUrl} size="md" />
                    <span className="break-words text-sm font-semibold text-content">{bank}</span>
                </div>
                <AuthorizationNotice />
            </div>
        </Modal>
    );
}
