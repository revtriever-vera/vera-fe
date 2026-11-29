import { useCallback, useRef, useState, type ReactElement, type RefObject } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Button } from '@/shared/ui/button';
import { MoneyInput } from '@/shared/ui/money-input';
import { asksForContribution, contributionSource, MAX_CONTRIBUTION_MINOR } from '../lib/projection-view';
import { showsBackToDetected, useContributionActions, type ContributionActions } from '../lib/use-contribution-actions';
import type { ProjectionDraft } from '../lib/use-projection-draft';
import { formatWholeMoney } from '../lib/sustain-view';

export interface ContributionEditorProps {
    readonly draft: ProjectionDraft;
    readonly currency: string;
}

interface ActionsProps extends ContributionEditorProps {
    readonly inputRef: RefObject<HTMLInputElement | null>;
}

function startsOpen(draft: ProjectionDraft): boolean {
    return asksForContribution(draft.base) || contributionSource(draft.base) === 'informed';
}

function useBackLabel(draft: ProjectionDraft, currency: string): string {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    const locale: SupportedLocale = useLocale();
    const detected: number = draft.base.detected?.monthlyMinor ?? 0;
    if (detected === 0) {
        return t('projection.backToNone');
    }
    return t('projection.backToDetected', { amount: formatWholeMoney(detected, currency, locale) });
}

function EditorActions({ draft, currency, inputRef }: ActionsProps): ReactElement | null {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    const actions: ContributionActions = useContributionActions(draft, currency);
    const backLabel: string = useBackLabel(draft, currency);
    const back: boolean = showsBackToDetected(draft);
    const after = (done: boolean): void => {
        if (done) {
            inputRef.current?.focus();
        }
    };
    if (!actions.canSave && !back) {
        return null;
    }
    return (
        <div className="flex flex-wrap gap-2">
            {actions.canSave ? (
                <Button size="sm" loading={actions.saving} onClick={(): void => void actions.save().then(after)}>
                    {actions.saving ? t('projection.saving') : t('projection.save')}
                </Button>
            ) : null}
            {back ? (
                <Button variant="ghost" size="sm" disabled={actions.saving} onClick={(): void => void actions.backToDetected().then(after)}>
                    {backLabel}
                </Button>
            ) : null}
        </div>
    );
}

interface InputProps extends ContributionEditorProps {
    readonly setInput: (element: HTMLInputElement | null) => void;
}

function ContributionInput({ draft, currency, setInput }: InputProps): ReactElement {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    const locale: SupportedLocale = useLocale();
    const max: string = formatCurrency(MAX_CONTRIBUTION_MINOR, currency, locale);
    return (
        <div className="max-w-xs">
            <MoneyInput
                ref={setInput}
                name="monthlyContribution"
                label={asksForContribution(draft.base) ? t('projection.fieldQuestion') : t('projection.fieldLabel')}
                value={draft.value}
                currency={currency}
                onChange={draft.change}
                error={draft.tooHigh ? t('projection.tooHigh', { max }) : undefined}
            />
        </div>
    );
}

function useFocusableInput(): {
    readonly inputRef: RefObject<HTMLInputElement | null>;
    readonly setInput: (element: HTMLInputElement | null) => void;
    readonly focusOnMount: () => void;
} {
    const inputRef: RefObject<HTMLInputElement | null> = useRef<HTMLInputElement | null>(null);
    const focusNext: RefObject<boolean> = useRef<boolean>(false);
    const setInput: (element: HTMLInputElement | null) => void = useCallback((element: HTMLInputElement | null): void => {
        inputRef.current = element;
        if (element !== null && focusNext.current) {
            focusNext.current = false;
            element.focus();
        }
    }, []);
    return {
        inputRef,
        setInput,
        focusOnMount: (): void => {
            focusNext.current = true;
        }
    };
}

export function ContributionEditor({ draft, currency }: ContributionEditorProps): ReactElement {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    const [open, setOpen] = useState<boolean>(startsOpen(draft));
    const { inputRef, setInput, focusOnMount } = useFocusableInput();
    if (!open) {
        return (
            <Button
                variant="secondary"
                size="sm"
                className="self-start"
                onClick={(): void => {
                    focusOnMount();
                    setOpen(true);
                }}
            >
                {t('projection.try')}
            </Button>
        );
    }
    return (
        <div className="flex flex-col gap-2">
            <ContributionInput draft={draft} currency={currency} setInput={setInput} />
            <EditorActions draft={draft} currency={currency} inputRef={inputRef} />
        </div>
    );
}
