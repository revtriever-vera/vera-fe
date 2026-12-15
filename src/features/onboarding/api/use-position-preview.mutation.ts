import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { FileTooLargeError } from '../lib/file-too-large-error';
import { MAX_FILE_BYTES, type PositionPreview } from '../types';
import { buildConversationFileForm } from './use-conversation-file.mutation';

export type PreviewMutation = UseMutationResult<PositionPreview, Error, string | File>;
export function usePositionPreview(): PreviewMutation {
    return useMutation({
        gcTime: 0,
        mutationFn: async (input: string | File): Promise<PositionPreview> => {
            if (typeof input === 'string')
                return unwrap(
                    await apiClient.POST('/onboarding/conversation/positions/preview', { body: { text: input, modelConsent: true } })
                );
            if (input.size > MAX_FILE_BYTES) throw new FileTooLargeError(input.name);
            return unwrap(
                await apiClient.POST('/onboarding/conversation/positions/preview/file', {
                    body: { file: input.name, modelConsent: 'true' },
                    bodySerializer: () => buildConversationFileForm({ file: input, modelConsent: true })
                })
            );
        }
    });
}
