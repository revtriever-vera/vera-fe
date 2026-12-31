import { useId, useState, type ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Modal } from '@/shared/ui/modal';
import type { ConnectionView } from '../../types';
import { useInstitutions } from '../api/use-institutions.query';
import { canReauthorizeStatus } from '../lib/connection-help';
import { findExistingConnectionForBank } from '../lib/institution-match';
import { CONNECTION_STATUS, type InstitutionView, type InstitutionsResponse } from '../types';
import { ConnectCpfStep } from './connect-cpf-step';
import { ExistingBankPrompt } from './existing-bank-prompt';
import { InstitutionPicker } from './institution-picker';

export interface ConnectBankModalProps {
    readonly connections: readonly ConnectionView[];
    readonly reauthorizingId: string | null;
    readonly onClose: () => void;
    readonly onReauthorize: (connection: ConnectionView) => void;
    readonly onFocusConnection: (connectionId: string) => void;
    readonly onStartedWithoutRedirect: (connection: ConnectionView) => void;
    readonly onStartConflict: (bankName: string) => void;
}

type Step =
    | { readonly kind: 'bank' }
    | { readonly kind: 'existing'; readonly institution: InstitutionView; readonly existing: ConnectionView }
    | { readonly kind: 'cpf'; readonly institution: InstitutionView; readonly hasActiveConnection: boolean };

function shouldPromptExisting(existing: ConnectionView | null): existing is ConnectionView {
    if (existing === null) {
        return false;
    }
    if (existing.status === CONNECTION_STATUS.awaitingAuthorization) {
        return true;
    }
    return canReauthorizeStatus(existing.status, existing.statusReason);
}

function modalDescription(t: UseTranslationResponse<'spendingConnections', undefined>['t'], step: Step): string {
    if (step.kind === 'bank') {
        return t('connect.stepBankDescription');
    }
    if (step.kind === 'existing') {
        return t('connect.stepExistingDescription', { bank: step.institution.name });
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
    return (
        <Button type="button" variant="ghost" disabled={busy} onClick={onClose}>
            {t('connect.cancel')}
        </Button>
    );
}

interface ModalBodySwitchProps {
    readonly step: Step;
    readonly formId: string;
    readonly institutions: UseQueryResult<InstitutionsResponse>;
    readonly reauthorizing: boolean;
    readonly callbacks: ConnectBankModalProps;
    readonly onSelectBank: (institution: InstitutionView) => void;
    readonly onBack: () => void;
    readonly onConnectAnother: (institution: InstitutionView) => void;
    readonly onBusyChange: (busy: boolean) => void;
}

function ExistingStepBody({
    step,
    reauthorizing,
    callbacks,
    onConnectAnother,
    onBack
}: {
    readonly step: Extract<Step, { kind: 'existing' }>;
    readonly reauthorizing: boolean;
    readonly callbacks: ConnectBankModalProps;
    readonly onConnectAnother: (institution: InstitutionView) => void;
    readonly onBack: () => void;
}): ReactElement {
    return (
        <ExistingBankPrompt
            institution={step.institution}
            existing={step.existing}
            reauthorizing={reauthorizing}
            onReauthorize={(connection: ConnectionView): void => {
                callbacks.onReauthorize(connection);
                callbacks.onClose();
            }}
            onViewExisting={(connection: ConnectionView): void => {
                callbacks.onClose();
                callbacks.onFocusConnection(connection.id);
            }}
            onConnectAnother={(): void => {
                onConnectAnother(step.institution);
            }}
            onChangeBank={onBack}
        />
    );
}

function ModalBodySwitch(props: ModalBodySwitchProps): ReactElement {
    const { step, callbacks } = props;
    if (step.kind === 'bank') {
        return <InstitutionPicker query={props.institutions} onSelect={props.onSelectBank} />;
    }
    if (step.kind === 'existing') {
        return (
            <ExistingStepBody
                step={step}
                reauthorizing={props.reauthorizing}
                callbacks={callbacks}
                onConnectAnother={props.onConnectAnother}
                onBack={props.onBack}
            />
        );
    }
    return (
        <ConnectCpfStep
            formId={props.formId}
            institution={step.institution}
            hasActiveConnection={step.hasActiveConnection}
            onChangeBank={props.onBack}
            onBusyChange={props.onBusyChange}
            onStartedWithoutRedirect={(connection: ConnectionView): void => {
                callbacks.onClose();
                callbacks.onStartedWithoutRedirect(connection);
            }}
            onConflict={(bankName: string): void => {
                callbacks.onClose();
                callbacks.onStartConflict(bankName);
            }}
        />
    );
}

function nextStepFor(connections: readonly ConnectionView[], institution: InstitutionView): Step {
    const existing: ConnectionView | null = findExistingConnectionForBank(connections, institution.name);
    if (shouldPromptExisting(existing)) {
        return { kind: 'existing', institution, existing };
    }
    return { kind: 'cpf', institution, hasActiveConnection: existing?.status === CONNECTION_STATUS.active };
}

export function ConnectBankModal(props: ConnectBankModalProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const formId: string = useId();
    const institutions: UseQueryResult<InstitutionsResponse> = useInstitutions(true);
    const [step, setStep] = useState<Step>({ kind: 'bank' });
    const [cpfBusy, setCpfBusy] = useState<boolean>(false);
    const reauthorizing: boolean = step.kind === 'existing' && props.reauthorizingId === step.existing.id;
    const busy: boolean = cpfBusy || reauthorizing;
    const goToBanks = (): void => {
        setCpfBusy(false);
        setStep({ kind: 'bank' });
    };
    return (
        <Modal
            title={t('connect.title')}
            description={modalDescription(t, step)}
            fullOnMobile
            onClose={props.onClose}
            footer={<ModalFooter step={step} formId={formId} busy={busy} onBack={goToBanks} onClose={props.onClose} />}
        >
            <ModalBodySwitch
                step={step}
                formId={formId}
                institutions={institutions}
                reauthorizing={reauthorizing}
                callbacks={props}
                onSelectBank={(institution: InstitutionView): void => {
                    setStep(nextStepFor(props.connections, institution));
                }}
                onBack={goToBanks}
                onConnectAnother={(institution: InstitutionView): void => {
                    setStep({ kind: 'cpf', institution, hasActiveConnection: false });
                }}
                onBusyChange={setCpfBusy}
            />
        </Modal>
    );
}
