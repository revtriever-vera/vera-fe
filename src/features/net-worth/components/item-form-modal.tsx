import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Modal } from '@/shared/ui/modal';
import { useItemForm, type ItemFormState } from '../lib/use-item-form';
import type { NetWorthKind } from '../types';
import { ITEM_FORM_ID, ItemForm } from './item-form';
import { KindPicker } from './kind-picker';

export interface ItemFormModalProps {
    readonly initialKind: NetWorthKind | null;
    readonly today: string;
    readonly onClose: () => void;
    readonly onCreated: (kind: NetWorthKind) => void;
}

function Footer({ state, onClose }: { readonly state: ItemFormState; readonly onClose: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    return (
        <>
            <Button variant="ghost" onClick={onClose}>
                {t('form.cancel')}
            </Button>
            {state.kind === null ? null : (
                <Button type="submit" form={ITEM_FORM_ID} loading={state.busy}>
                    {state.busy ? t('form.saving') : t('form.save')}
                </Button>
            )}
        </>
    );
}

export function ItemFormModal({ initialKind, today, onClose, onCreated }: ItemFormModalProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const state: ItemFormState = useItemForm({ initialKind, today, onCreated });
    return (
        <Modal
            title={state.kind === null ? t('form.pickTitle') : t(`kinds.${state.kind}`)}
            fullOnMobile
            onClose={onClose}
            footer={<Footer state={state} onClose={onClose} />}
        >
            {state.kind === null ? <KindPicker onPick={state.pick} /> : <ItemForm state={state} kind={state.kind} />}
        </Modal>
    );
}
