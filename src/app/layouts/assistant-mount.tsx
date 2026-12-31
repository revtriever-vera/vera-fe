import type { ReactElement } from 'react';
import { AssistantLauncher } from '@/features/assistant/components/assistant-launcher';
import { AssistantSlotsContext, type AssistantSlots } from '@/features/assistant/lib/assistant-slots';
import { ScriptHistoryMessage } from '@/features/onboarding/components/script-history-message';
import { ScriptResumeBand } from '@/features/onboarding/components/script-resume-band';
import { OnboardingSlotsContext } from '@/features/onboarding/lib/onboarding-slots';
import { InvestmentImportReview } from '@/features/portfolio/imports/components/investment-import-review';
import { PayloadFrame } from '@/features/summaries/components/payload-modal';
import { SummaryConsentRequest } from '@/features/summaries/components/summary-consent-request';
import { ONBOARDING_SLOTS } from './onboarding-mount';

export const ASSISTANT_SLOTS: AssistantSlots = {
    ConsentRequest: SummaryConsentRequest,
    SentFrame: PayloadFrame,
    ImportReview: InvestmentImportReview,
    ScriptMessage: ScriptHistoryMessage,
    ScriptResume: ScriptResumeBand
};

export function AssistantMount(): ReactElement {
    return (
        <OnboardingSlotsContext value={ONBOARDING_SLOTS}>
            <AssistantSlotsContext value={ASSISTANT_SLOTS}>
                <AssistantLauncher />
            </AssistantSlotsContext>
        </OnboardingSlotsContext>
    );
}
