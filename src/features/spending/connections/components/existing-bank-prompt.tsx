import { useEffect, useRef, type ReactElement, type RefObject } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { InstitutionAvatar } from '../../components/institution-avatar';
import type { ConnectionView } from '../../types';
import type { ReauthorizeCallOptions } from '../lib/use-reauthorize-flow';
import { CONNECTION_STATUS, type InstitutionView } from '../types';
import { AuthorizationNotice } from './authorization-notice';

export interface ExistingBankPromptProps {
    readonly institution: InstitutionView;
    readonly existing: ConnectionView;
    readonly reauthorizing: boolean;
    readonly reauthorizeDisabled: boolean;
    readonly onReauthorize: (connection: ConnectionView, options: ReauthorizeCallOptions) => void;
    readonly onViewExisting: (connection: ConnectionView) => void;
    readonly onConnectAnother: () => void;
    readonly onClose: () => void;
}

function PrimaryAction({
    existing,
    reauthorizing,
    reauthorizeDisabled,
    onReauthorize,
    onViewExisting
}: {
    readonly existing: ConnectionView;
    readonly reauthorizing: boolean;
    readonly reauthorizeDisabled: boolean;
    readonly onReauthorize: () => void;
    readonly onViewExisting: (connection: ConnectionView) => void;
}): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    if (existing.status === CONNECTION_STATUS.awaitingAuthorization) {
        return (
            <Button
                type="button"
                onClick={(): void => {
                    onViewExisting(existing);
                }}
            >
                {t('connect.existing.viewExisting')}
            </Button>
        );
    }
    return (
        <Button type="button" loading={reauthorizing} disabled={reauthorizeDisabled} onClick={onReauthorize}>
            {reauthorizing ? t('banks.reauthorizing') : t('connect.existing.renewAction')}
        </Button>
    );
}

function ExistingBankHeader({
    institution,
    headingRef
}: {
    readonly institution: InstitutionView;
    readonly headingRef: RefObject<HTMLHeadingElement | null>;
}): ReactElement {
    return (
        <div className="flex items-center gap-3 rounded-control border border-border bg-surface-muted px-3 py-2">
            <InstitutionAvatar name={institution.name} logoUrl={institution.logoUrl} size="md" />
            <h3 ref={headingRef} tabIndex={-1} className="m-0 break-words text-sm font-semibold text-content focus:outline-none">
                {institution.name}
            </h3>
        </div>
    );
}

export function ExistingBankPrompt(props: ExistingBankPromptProps): ReactElement {
    const { institution, existing, reauthorizing, reauthorizeDisabled, onReauthorize, onViewExisting, onConnectAnother, onClose } = props;
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const headingRef: RefObject<HTMLHeadingElement | null> = useRef<HTMLHeadingElement | null>(null);
    const mountedRef: RefObject<boolean> = useRef<boolean>(true);
    const isAwaiting: boolean = existing.status === CONNECTION_STATUS.awaitingAuthorization;

    useEffect((): (() => void) => {
        mountedRef.current = true;
        headingRef.current?.focus();
        return (): void => {
            mountedRef.current = false;
        };
    }, []);

    const handleReauthorize = (): void => {
        onReauthorize(existing, { isDiscarded: (): boolean => !mountedRef.current, onFinished: onClose });
    };

    return (
        <div className="flex flex-col gap-4">
            <ExistingBankHeader institution={institution} headingRef={headingRef} />
            <Alert
                tone="caution"
                title={t(isAwaiting ? 'connect.existing.awaitingTitle' : 'connect.existing.renewTitle', { bank: institution.name })}
                detail={t(isAwaiting ? 'connect.existing.awaitingDetail' : 'connect.existing.renewDetail')}
            />
            {isAwaiting ? null : <AuthorizationNotice />}
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <PrimaryAction
                    existing={existing}
                    reauthorizing={reauthorizing}
                    reauthorizeDisabled={reauthorizeDisabled}
                    onReauthorize={handleReauthorize}
                    onViewExisting={onViewExisting}
                />
                <Button type="button" variant="secondary" disabled={reauthorizing} onClick={onConnectAnother}>
                    {t('connect.existing.connectAnother', { bank: institution.name })}
                </Button>
            </div>
        </div>
    );
}
