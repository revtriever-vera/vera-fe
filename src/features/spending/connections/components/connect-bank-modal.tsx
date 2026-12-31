import { useId, useState, type ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Modal } from '@/shared/ui/modal';
import type { ConnectionView } from '../../types';
import { useInstitutions } from '../api/use-institutions.query';
import { canReauthorizeStatus } from '../lib/connection-help';
import { findExistingConnectionForBank } from '../lib/institution-match';
import type { ReauthorizeCallOptions } from '../lib/use-reauthorize-flow';
import { CONNECTION_STATUS, type InstitutionView, type InstitutionsResponse } from '../types';
import { ConnectCpfStep } from './connect-cpf-step';
import { ExistingBankPrompt } from './existing-bank-prompt';
import { InstitutionPicker } from './institution-picker';

export interface ConnectBankModalProps {
    readonly connections: readonly ConnectionView[];
    readonly reauthorizingId: string | null;
    readonly onClose: () => void;
    readonly onReauthorize: (connection: ConnectionView, options?: ReauthorizeCallOptions) => void;
    readonly onFocusConnection: (connectionId: string) => void;
    readonly onStartedWithoutRedirect: (connection: ConnectionView) => void;
    readonly onStartConflict: (bankName: string) => void;
}

type Step =
    | { readonly kind: 'bank' }
    | { readonly kind: 'existing'; readonly institution: InstitutionView; readonly existing: ConnectionView }
    | { readonly kind: 'cpf'; readonly institution: InstitutionView; readonly hasActiveConnection: boolean };

function shouldPromptExisting(existing: ConnectionView): boolean {
    if (existing.status === CONNECTION_STATUS.awaitingAuthorization) {
        return true;
    }
    return canReauthorizeStatus(existing.status, existing.statusReason);
}

function nextStepFor(connections: readonly ConnectionView[], institution: InstitutionView): Step {
    const existing: ConnectionView | null = findExistingConnectionForBank(connections, institution.name);
    if (existing !== null && shouldPromptExisting(existing)) {
        return { kind: 'existing', institution, existing };
    }
    return { kind: 'cpf', institution, hasActiveConnection: existing?.status === CONNECTION_STATUS.active };
}

function modalDescription(t: UseTranslationResponse<'spendingConnections', undefined>['t'], step: Step): string | undefined {
    if (step.kind === 'bank') {
        return t('connect.stepBankDescription');
    }
    if (step.kind === 'existing') {
        return undefined;
    }
    return t('connect.stepCpfDescription', { bank: step.institution.name });
}

interface ModalFooterProps {
    readonly step: Step;
    readonly formId: string;
    readonly busy: boolean;
    readonly onBack: () => void;
    readonly onClose: () => void;
}

function ModalFooter({ step, formId, busy, onBack, onClose }: ModalFooterProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    if (step.kind === 'cpf') {
        return (
            <>
                <Button type="button" variant="ghost" disabled={busy} onClick={onBack}>
                    {t('connect.back')}
                </Button>
                <Button type="submit" form={formId} loading={busy}>
                    {busy ? t('connect.submitting') : t('connect.submit')}
                </Button>
            </>
        );
    }
    if (step.kind === 'existing') {
        return (
            <Button type="button" variant="ghost" disabled={busy} onClick={onBack}>
                {t('connect.back')}
            </Button>
        );
    }
    return (
        <Button type="button" variant="ghost" disabled={busy} onClick={onClose}>
            {t('connect.cancel')}
        </Button>
    );
}

interface StepActions {
    readonly onSelectBank: (institution: InstitutionView) => void;
    readonly onConnectAnother: (institution: InstitutionView) => void;
    readonly onBusyChange: (busy: boolean) => void;
    readonly onReauthorize: (connection: ConnectionView, options: ReauthorizeCallOptions) => void;
    readonly onViewExisting: (connection: ConnectionView) => void;
    readonly onStartedWithoutRedirect: (connection: ConnectionView) => void;
    readonly onConflict: (bankName: string) => void;
    readonly onClose: () => void;
}

interface StepContentProps {
    readonly step: Step;
    readonly formId: string;
    readonly institutions: UseQueryResult<InstitutionsResponse>;
    readonly reauthorizing: boolean;
    readonly reauthorizeDisabled: boolean;
    readonly actions: StepActions;
}

function StepContent({ step, formId, institutions, reauthorizing, reauthorizeDisabled, actions }: StepContentProps): ReactElement {
    if (step.kind === 'bank') {
        return <InstitutionPicker query={institutions} onSelect={actions.onSelectBank} />;
    }
    if (step.kind === 'existing') {
        const connectAnother = (): void => {
            actions.onConnectAnother(step.institution);
        };
        return (
            <ExistingBankPrompt
                institution={step.institution}
                existing={step.existing}
                reauthorizing={reauthorizing}
                reauthorizeDisabled={reauthorizeDisabled}
                onReauthorize={actions.onReauthorize}
                onViewExisting={actions.onViewExisting}
                onConnectAnother={connectAnother}
                onClose={actions.onClose}
            />
        );
    }
    return (
        <ConnectCpfStep
            formId={formId}
            institution={step.institution}
            hasActiveConnection={step.hasActiveConnection}
            onBusyChange={actions.onBusyChange}
            onStartedWithoutRedirect={actions.onStartedWithoutRedirect}
            onConflict={actions.onConflict}
        />
    );
}

function buildStepActions(params: {
    readonly connections: readonly ConnectionView[];
    readonly setStep: (next: Step) => void;
    readonly setCpfBusy: (busy: boolean) => void;
    readonly onClose: () => void;
    readonly onReauthorize: (connection: ConnectionView, options?: ReauthorizeCallOptions) => void;
    readonly onFocusConnection: (connectionId: string) => void;
    readonly onStartedWithoutRedirect: (connection: ConnectionView) => void;
    readonly onStartConflict: (bankName: string) => void;
}): StepActions {
    return {
        onSelectBank: (institution: InstitutionView): void => {
            params.setStep(nextStepFor(params.connections, institution));
        },
        onConnectAnother: (institution: InstitutionView): void => {
            params.setStep({ kind: 'cpf', institution, hasActiveConnection: false });
        },
        onBusyChange: params.setCpfBusy,
        onReauthorize: params.onReauthorize,
        onViewExisting: (connection: ConnectionView): void => {
            params.onClose();
            params.onFocusConnection(connection.id);
        },
        onStartedWithoutRedirect: (connection: ConnectionView): void => {
            params.onClose();
            params.onStartedWithoutRedirect(connection);
        },
        onConflict: (bankName: string): void => {
            params.onClose();
            params.onStartConflict(bankName);
        },
        onClose: params.onClose
    };
}

export function ConnectBankModal(props: ConnectBankModalProps): ReactElement {
    const { connections, reauthorizingId, onClose, onReauthorize, onFocusConnection, onStartedWithoutRedirect, onStartConflict } = props;
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const formId: string = useId();
    const institutions: UseQueryResult<InstitutionsResponse> = useInstitutions(true);
    const [step, setStep] = useState<Step>({ kind: 'bank' });
    const [cpfBusy, setCpfBusy] = useState<boolean>(false);
    const reauthorizing: boolean = step.kind === 'existing' && reauthorizingId === step.existing.id;
    const busy: boolean = cpfBusy || reauthorizing;
    const goToBanks = (): void => {
        setCpfBusy(false);
        setStep({ kind: 'bank' });
    };
    const actions: StepActions = buildStepActions({
        connections,
        setStep,
        setCpfBusy,
        onClose,
        onReauthorize,
        onFocusConnection,
        onStartedWithoutRedirect,
        onStartConflict
    });
    return (
        <Modal
            title={t('connect.title')}
            description={modalDescription(t, step)}
            fullOnMobile
            onClose={onClose}
            footer={<ModalFooter step={step} formId={formId} busy={busy} onBack={goToBanks} onClose={onClose} />}
        >
            <StepContent
                step={step}
                formId={formId}
                institutions={institutions}
                reauthorizing={reauthorizing}
                reauthorizeDisabled={reauthorizingId !== null}
                actions={actions}
            />
        </Modal>
    );
}
