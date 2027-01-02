import { useEffect, useId, useRef, useState, type ReactElement, type RefObject, type SyntheticEvent } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import type { SelectChoice } from '@/shared/ui/select-menu';
import { InstitutionAvatar } from '../../components/institution-avatar';
import { LabeledSelect } from '../../imports/components/labeled-select';
import type { ImportTarget } from '../../imports/lib/build-import-form-data';
import { NEW_ACCOUNT_KINDS } from '../../imports/schemas/account-target.schema';
import type { AccountKind } from '../../types';
import type { AccountCandidate } from '../lib/account-candidates';
import type { PendingAccountState } from '../lib/use-surplus-upload';

type NewAccountKind = (typeof NEW_ACCOUNT_KINDS)[number];

export interface AccountPickerPanelProps {
    readonly state: PendingAccountState;
    readonly busy: boolean;
    readonly onPick: (target: ImportTarget) => void;
    readonly onCancel: () => void;
}

const KNOWN_KINDS: ReadonlySet<string> = new Set<string>(NEW_ACCOUNT_KINDS);
const CANDIDATE_BTN_CLASS: string =
    'flex min-h-12 w-full items-center justify-between gap-3 rounded-control border border-border bg-surface px-3 py-2 text-start transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60';

function kindLabelOf(kind: string, tSpending: UseTranslationResponse<'spending', undefined>['t']): string {
    return KNOWN_KINDS.has(kind) ? tSpending(`accountKinds.${kind as NewAccountKind}`) : tSpending('accountKinds.other');
}

function CandidateButton(props: {
    readonly candidate: AccountCandidate;
    readonly isCurrent: boolean;
    readonly busy: boolean;
    readonly onSelect: (id: string) => void;
}): ReactElement {
    const { candidate, isCurrent, busy, onSelect } = props;
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    const { t: ts }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const kindText: string = kindLabelOf(candidate.kind, ts);
    const detail: string =
        candidate.numberLast4 === null ? kindText : `${kindText} · ${t('spending.accountPicker.last4', { last4: candidate.numberLast4 })}`;
    return (
        <button
            type="button"
            disabled={busy || isCurrent}
            onClick={(): void => {
                onSelect(candidate.id);
            }}
            className={CANDIDATE_BTN_CLASS}
        >
            <span className="flex min-w-0 items-center gap-2.5">
                {candidate.institutionLogoUrl === null ? null : (
                    <InstitutionAvatar
                        name={candidate.institutionName ?? candidate.name}
                        logoUrl={candidate.institutionLogoUrl}
                        size="sm"
                    />
                )}
                <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-bold text-content">{candidate.name}</span>
                    <span className="text-xs text-content-muted">{detail}</span>
                </span>
            </span>
            {isCurrent ? <Badge>{t('spending.accountPicker.currentTag')}</Badge> : null}
        </button>
    );
}

interface NewAccountDraft {
    readonly name: string;
    readonly kind: AccountKind;
    readonly institution: string;
    readonly nameError: string | undefined;
}

function kindChoicesOf(ts: UseTranslationResponse<'spending', undefined>['t']): readonly SelectChoice[] {
    return NEW_ACCOUNT_KINDS.map((value: NewAccountKind): SelectChoice => ({
        value,
        label: ts(`accountKinds.${value}`),
        warning: null
    }));
}

interface NewAccountInputsProps {
    readonly draft: NewAccountDraft;
    readonly onNameChange: (value: string) => void;
    readonly onKindChange: (value: AccountKind) => void;
    readonly onInstitutionChange: (value: string) => void;
}

function AccountTextField(props: {
    readonly label: string;
    readonly placeholder?: string;
    readonly value: string;
    readonly error?: string;
    readonly onValueChange: (value: string) => void;
}): ReactElement {
    const { label, placeholder, value, error, onValueChange } = props;
    return (
        <Field
            label={label}
            placeholder={placeholder}
            value={value}
            error={error}
            className="text-base sm:text-sm"
            onChange={(event): void => {
                onValueChange(event.target.value);
            }}
        />
    );
}

function NewAccountInputs({ draft, onNameChange, onKindChange, onInstitutionChange }: NewAccountInputsProps): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    const { t: ts }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const kindLabel: string = t('spending.accountPicker.kindLabel');
    return (
        <>
            <AccountTextField
                label={t('spending.accountPicker.nameLabel')}
                placeholder={t('spending.accountPicker.namePlaceholder')}
                value={draft.name}
                error={draft.nameError}
                onValueChange={onNameChange}
            />
            <LabeledSelect
                label={kindLabel}
                value={draft.kind}
                choices={kindChoicesOf(ts)}
                placeholder={kindLabel}
                onChange={(next: string): void => {
                    onKindChange(next as AccountKind);
                }}
            />
            <AccountTextField
                label={t('spending.accountPicker.institutionLabel')}
                value={draft.institution}
                onValueChange={onInstitutionChange}
            />
        </>
    );
}

function NewAccountActions(props: {
    readonly busy: boolean;
    readonly onBack: (() => void) | null;
    readonly onCancel: () => void;
}): ReactElement {
    const { busy, onBack, onCancel } = props;
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    return (
        <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={busy} className="min-h-11">
                {busy ? t('spending.accountPicker.submitting') : t('spending.accountPicker.submitNew')}
            </Button>
            {onBack === null ? null : (
                <Button variant="secondary" disabled={busy} onClick={onBack} className="min-h-11">
                    {t('spending.accountPicker.chooseExisting')}
                </Button>
            )}
            <Button variant="ghost" disabled={busy} onClick={onCancel} className="min-h-11 shadow-none!">
                {t('spending.accountPicker.cancel')}
            </Button>
        </div>
    );
}

function NewAccountForm(props: {
    readonly busy: boolean;
    readonly onSubmit: (target: ImportTarget) => void;
    readonly onBack: (() => void) | null;
    readonly onCancel: () => void;
}): ReactElement {
    const { busy, onSubmit, onBack, onCancel } = props;
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    const [name, setName] = useState<string>('');
    const [kind, setKind] = useState<AccountKind>('credit_card');
    const [institution, setInstitution] = useState<string>('');
    const [nameError, setNameError] = useState<string | undefined>(undefined);
    const handleSubmit = (event: SyntheticEvent<HTMLFormElement>): void => {
        event.preventDefault();
        const trimmed: string = name.trim();
        if (trimmed === '') {
            setNameError(t('spending.accountPicker.nameRequired'));
            return;
        }
        const inst: string = institution.trim();
        onSubmit({ newAccountName: trimmed, newAccountKind: kind, newAccountInstitution: inst === '' ? undefined : inst });
    };
    return (
        <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-3">
            <NewAccountInputs
                draft={{ name, kind, institution, nameError }}
                onNameChange={(value: string): void => {
                    setName(value);
                    setNameError(undefined);
                }}
                onKindChange={setKind}
                onInstitutionChange={setInstitution}
            />
            <NewAccountActions busy={busy} onBack={onBack} onCancel={onCancel} />
        </form>
    );
}

function CandidateList(props: {
    readonly candidates: readonly AccountCandidate[];
    readonly currentAccountId: string | null;
    readonly busy: boolean;
    readonly onPick: (target: ImportTarget) => void;
    readonly onCreate: () => void;
    readonly onCancel: () => void;
}): ReactElement {
    const { candidates, currentAccountId, busy, onPick, onCreate, onCancel } = props;
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    return (
        <div className="flex flex-col gap-2">
            <ul className="flex flex-col gap-2">
                {candidates.map((candidate: AccountCandidate): ReactElement => (
                    <li key={candidate.id}>
                        <CandidateButton
                            candidate={candidate}
                            isCurrent={candidate.id === currentAccountId}
                            busy={busy}
                            onSelect={(accountId: string): void => {
                                onPick({ accountId });
                            }}
                        />
                    </li>
                ))}
            </ul>
            <div className="flex flex-wrap gap-2 pt-1">
                <Button variant="secondary" disabled={busy} onClick={onCreate} className="min-h-11">
                    {t('spending.accountPicker.createToggle')}
                </Button>
                <Button variant="ghost" disabled={busy} onClick={onCancel} className="min-h-11 shadow-none!">
                    {t('spending.accountPicker.cancel')}
                </Button>
            </div>
        </div>
    );
}

function PickerHeader({ titleId, heading }: { readonly titleId: string; readonly heading: string }): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    const headingRef: RefObject<HTMLHeadingElement | null> = useRef<HTMLHeadingElement | null>(null);
    useEffect((): void => {
        headingRef.current?.focus();
    }, []);
    return (
        <div className="flex flex-col gap-1">
            <h3 ref={headingRef} id={titleId} tabIndex={-1} className="text-sm font-extrabold text-content focus:outline-none">
                {heading}
            </h3>
            <p className="text-sm text-content-muted">{t('spending.accountPicker.hint')}</p>
        </div>
    );
}

export function AccountPickerPanel({ state, busy, onPick, onCancel }: AccountPickerPanelProps): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    const titleId: string = useId();
    const [creating, setCreating] = useState<boolean>(state.candidates.length === 0);
    const heading: string =
        state.mode === 'switch'
            ? t('spending.accountPicker.switchTitle', { file: state.file.name })
            : t('spending.accountPicker.selectTitle');
    const showList = (): void => {
        setCreating(false);
    };
    const showForm = (): void => {
        setCreating(true);
    };
    const backToList: (() => void) | null = state.candidates.length === 0 ? null : showList;
    return (
        <section aria-labelledby={titleId} className="flex flex-col gap-3 rounded-md border border-accent-soft bg-accent-tint p-3.5">
            <PickerHeader titleId={titleId} heading={heading} />
            {creating ? (
                <NewAccountForm busy={busy} onSubmit={onPick} onBack={backToList} onCancel={onCancel} />
            ) : (
                <CandidateList
                    candidates={state.candidates}
                    currentAccountId={state.currentAccountId}
                    busy={busy}
                    onPick={onPick}
                    onCreate={showForm}
                    onCancel={onCancel}
                />
            )}
        </section>
    );
}
