import type { ReactElement } from 'react';
import { z } from 'zod';
import { createFileRoute } from '@tanstack/react-router';
import { ASSISTANT_SLOTS } from '@/app/layouts/assistant-mount';
import { AssistantSlotsContext } from '@/features/assistant/lib/assistant-slots';
import { CopilotPage } from '@/features/assistant/pages/copilot-page';

function CopilotRoute(): ReactElement {
    return (
        <AssistantSlotsContext value={ASSISTANT_SLOTS}>
            <CopilotPage />
        </AssistantSlotsContext>
    );
}

export const Route = createFileRoute('/_auth/_app/copilot')({
    validateSearch: z.object({ example: z.literal('expense').optional().catch(undefined) }),
    component: CopilotRoute
});
