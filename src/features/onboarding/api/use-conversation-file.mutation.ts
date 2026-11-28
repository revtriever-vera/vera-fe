import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import { track } from '@/shared/lib/analytics';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { ConversationFileBody, ConversationFileInput, OnboardingConversation } from '../types';
import { applyConversation } from './apply-conversation';

export function buildConversationFileForm({ file, modelConsent, enableModule }: ConversationFileInput): FormData {
    const form: FormData = new FormData();
    form.append('file', file, file.name);
    if (modelConsent === true) {
        form.append('modelConsent', 'true');
    }
    if (enableModule !== undefined) {
        form.append('enableModule', enableModule);
    }
    return form;
}

export function useConversationFile(): UseMutationResult<OnboardingConversation, Error, ConversationFileInput> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (input: ConversationFileInput): Promise<OnboardingConversation> =>
            unwrap(
                await apiClient.POST('/onboarding/conversation/files', {
                    body: buildConversationFileForm(input) as unknown as ConversationFileBody
                })
            ),
        onSuccess: async (conversation: OnboardingConversation, input: ConversationFileInput): Promise<void> => {
            track('onboarding_file', { modelConsent: input.modelConsent === true, enableModule: input.enableModule ?? null });
            await applyConversation(queryClient, conversation);
        }
    });
}
