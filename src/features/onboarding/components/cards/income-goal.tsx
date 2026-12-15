import { useState, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { MoneyInput } from '@/shared/ui/money-input';
import { INCOME_CURRENCY, MAX_INCOME_MINOR, type ConversationAction, type ConversationChip } from '../../types';
import { ChatChips } from '../chat-chips';
import { CardFrame } from './card-frame';

export interface IncomeGoalProps {
    readonly chips: readonly ConversationChip[];
    readonly open: boolean;
    readonly busy: boolean;
    readonly onAction: (action: ConversationAction) => void;
}

export function incomeOf(minor: number | null): number | null {
    if (minor === null || minor <= 0 || minor > MAX_INCOME_MINOR) {
        return null;
    }
    return minor;
}

export function withIncome(action: ConversationAction, incomeMinor: number | null): ConversationAction {
    return action.type === 'GOAL' ? { ...action, incomeMinor } : action;
}

export function IncomeGoal({ chips, open, busy, onAction }: IncomeGoalProps): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const [typed, setTyped] = useState<number | null>(null);
    const tooHigh: boolean = typed !== null && typed > MAX_INCOME_MINOR;
    const enabled: boolean = open && !busy;
    return (
        <>
            {open ? (
                <CardFrame open={open}>
                    <MoneyInput
                        label={t('incomeLabel')}
                        hint={t('incomeHint')}
                        error={tooHigh ? t('incomeTooHigh') : undefined}
                        value={typed}
                        currency={INCOME_CURRENCY}
                        disabled={!enabled}
                        onChange={setTyped}
                    />
                </CardFrame>
            ) : null}
            <ChatChips
                chips={chips}
                enabled={enabled && !tooHigh}
                onAction={(action: ConversationAction): void => {
                    onAction(withIncome(action, incomeOf(typed)));
                }}
            />
        </>
    );
}
