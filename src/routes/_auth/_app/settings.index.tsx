import type { ReactElement } from 'react';
import { Navigate, createFileRoute } from '@tanstack/react-router';
import { firstSettingsTab } from '@/features/settings/lib/settings-tabs';
import { useSettingsContext, type SettingsContextState } from '@/features/settings/lib/use-settings-context';

function SettingsIndex(): ReactElement | null {
    const { context, ready }: SettingsContextState = useSettingsContext();
    if (!ready) {
        return null;
    }
    return <Navigate to="/settings/$tab" params={{ tab: firstSettingsTab(context) }} replace />;
}

export const Route = createFileRoute('/_auth/_app/settings/')({
    component: SettingsIndex
});
