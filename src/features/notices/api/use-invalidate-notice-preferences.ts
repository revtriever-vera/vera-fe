import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { noticesKeys } from './notices-keys';

export function useInvalidateNoticePreferences(): () => Promise<void> {
    const queryClient: QueryClient = useQueryClient();
    return async (): Promise<void> => {
        await queryClient.invalidateQueries({ queryKey: noticesKeys.preferences() });
    };
}
