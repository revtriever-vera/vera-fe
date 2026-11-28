import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { conversationProgress, type ProgressItem } from '../lib/conversation-progress';
import { SEGMENT_STATE, type OnboardingConversation, type ProgressSegment, type SegmentState } from '../types';

export interface ChatProgressProps {
    readonly conversation: OnboardingConversation;
}

const SEGMENT_KEYS: Readonly<Record<ProgressSegment, 'segmentModules' | 'segmentPortfolio' | 'segmentSpending' | 'segmentDone'>> = {
    modules: 'segmentModules',
    portfolio: 'segmentPortfolio',
    spending: 'segmentSpending',
    done: 'segmentDone'
};

const STATE_KEYS: Readonly<Record<SegmentState, 'segmentStateCurrent' | 'segmentStateDone' | 'segmentStateOff' | 'segmentStateAhead'>> = {
    current: 'segmentStateCurrent',
    done: 'segmentStateDone',
    off: 'segmentStateOff',
    ahead: 'segmentStateAhead'
};

const STATE_STYLES: Readonly<Record<SegmentState, string>> = {
    [SEGMENT_STATE.current]: 'bg-accent-soft text-accent-strong',
    [SEGMENT_STATE.done]: 'bg-positive-soft text-positive',
    [SEGMENT_STATE.off]: 'bg-surface-muted text-content-subtle line-through',
    [SEGMENT_STATE.ahead]: 'bg-surface-muted text-content-subtle'
};

export function ChatProgress({ conversation }: ChatProgressProps): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    return (
        <ol aria-label={t('progressLabel')} className="m-0 flex list-none flex-wrap gap-1.5 p-0">
            {conversationProgress(conversation).map((item: ProgressItem): ReactElement => {
                const label: string = t(SEGMENT_KEYS[item.segment]);
                return (
                    <li key={item.segment} className={cn('rounded-full px-2.5 py-0.5 text-xs font-bold', STATE_STYLES[item.state])}>
                        <span aria-hidden="true">{label}</span>
                        <span className="sr-only">{t(STATE_KEYS[item.state], { segment: label })}</span>
                    </li>
                );
            })}
        </ol>
    );
}
