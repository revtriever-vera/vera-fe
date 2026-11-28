import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { hasChosenModules } from '../../lib/conversation-progress';
import type { ConversationModules, ConversationPending } from '../../types';
import type { MessageCardProps } from './card-props';

type ModulesKey = 'summaryModulesBoth' | 'summaryModulesPortfolio' | 'summaryModulesSpending' | 'summaryModulesNone';

export function modulesKeyOf(modules: ConversationModules, chosen: boolean): ModulesKey {
    if (!chosen) {
        return 'summaryModulesNone';
    }
    if (modules.portfolio && modules.spending) {
        return 'summaryModulesBoth';
    }
    if (modules.portfolio) {
        return 'summaryModulesPortfolio';
    }
    return modules.spending ? 'summaryModulesSpending' : 'summaryModulesNone';
}

function offHintKey(modules: ConversationModules, chosen: boolean): 'summaryPortfolioOff' | 'summarySpendingOff' | null {
    if (!chosen || modules.portfolio === modules.spending) {
        return null;
    }
    return modules.portfolio ? 'summarySpendingOff' : 'summaryPortfolioOff';
}

function PendingList({ pending }: { readonly pending: readonly ConversationPending[] }): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    if (pending.length === 0) {
        return <dd className="m-0 font-bold">{t('summaryNoPending')}</dd>;
    }
    return (
        <dd className="m-0">
            <ul className="m-0 flex list-none flex-col gap-1 p-0 font-bold">
                {pending.map((item: ConversationPending): ReactElement => (
                    <li key={item.key}>{item.label}</li>
                ))}
            </ul>
        </dd>
    );
}

export function SummaryCard({ conversation }: MessageCardProps): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const chosen: boolean = hasChosenModules(conversation);
    const hint: ReturnType<typeof offHintKey> = offHintKey(conversation.modules, chosen);
    return (
        <div className="flex flex-col gap-2 rounded-card border border-border bg-surface p-3 text-content">
            <dl className="m-0 flex flex-col gap-2">
                <div className="flex justify-between gap-3 border-b border-border pb-2">
                    <dt className="text-content-muted">{t('summaryModules')}</dt>
                    <dd className="m-0 text-right font-bold">{t(modulesKeyOf(conversation.modules, chosen))}</dd>
                </div>
                <div className="flex flex-col gap-1">
                    <dt className="text-content-muted">{t('summaryPending')}</dt>
                    <PendingList pending={conversation.pending} />
                </div>
            </dl>
            {hint === null ? null : <p className="m-0 text-xs text-content-subtle">{t(hint)}</p>}
        </div>
    );
}
