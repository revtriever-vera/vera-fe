import { useCallback, type ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import type { MembersList } from '@/features/members/types';
import { Navigate, createFileRoute, useNavigate, type UseNavigateResult } from '@tanstack/react-router';
import { useMembers } from '@/features/members/api/use-members.query';
import { PlanTab } from '@/features/billing/components/plan-tab';
import { billingSearchSchema, type BillingSearch } from '@/features/billing/schemas/billing-search.schema';
import { useCalendarConnection } from '@/features/calendar/api/use-calendar-connection.query';
import { CalendarTab } from '@/features/calendar/components/calendar-tab';
import { calendarSearchSchema, type CalendarSearch } from '@/features/calendar/schemas/calendar-search.schema';
import { CONNECTION_STATUS, type ConnectionView } from '@/features/calendar/types';
import { IntegrationsTab } from '@/features/integrations/components/integrations-tab';
import { NoticePreferencesCard } from '@/features/notices/components/notice-preferences-card';
import { PreferencesTab } from '@/features/account/pages/preferences-tab';
import { PrivacyTab } from '@/features/account/pages/privacy-tab';
import { MembersPage } from '@/features/members/pages/members-page';
import { resolveSettingsTab } from '@/features/settings/lib/settings-tabs';
import { useSettingsContext, type SettingsContextState } from '@/features/settings/lib/use-settings-context';
import { useTrackSettingsViewed } from '@/features/settings/lib/use-track-settings-viewed';
import type { SettingsTabId } from '@/features/settings/types';
import { ModulesTab } from '@/features/settings/modules/components/modules-tab';
import { WhatsAppTab } from '@/features/whatsapp/components/whatsapp-tab';
import { ConnectionsPage } from '@/features/spending/connections/pages/connections-page';
import { SummariesPrivacyCard } from '@/features/summaries/components/summaries-privacy-card';
import { layoutSearchSchema } from '@/features/spending/schemas/spending-search.schema';
import type { BillingState } from '@/shared/lib/billing/billing-context';
import type { FeatureAccess } from '@/shared/lib/billing/billing-types';
import { useBilling } from '@/shared/lib/billing/use-billing';

const TAB_CONTENT: Readonly<Record<SettingsTabId, () => ReactElement>> = {
    plan: (): ReactElement => <PlanRoute />,
    integrations: (): ReactElement => <IntegrationsTab />,
    people: (): ReactElement => <MembersPage />,
    whatsapp: (): ReactElement => <WhatsAppRoute />,
    calendar: (): ReactElement => <CalendarRoute />,
    banks: (): ReactElement => <ConnectionsPage />,
    modules: (): ReactElement => <ModulesTab />,
    preferences: (): ReactElement => <PreferencesTab noticesSlot={<NoticePreferencesCard />} />,
    privacy: (): ReactElement => <PrivacyTab summariesSlot={<SummariesPrivacyCard />} />
};

function PlanRoute(): ReactElement {
    const search: BillingSearch = Route.useSearch();
    const navigate: UseNavigateResult<'/settings/$tab'> = useNavigate({ from: '/settings/$tab' });
    const clear = useCallback((): void => {
        void navigate({ search: {}, replace: true });
    }, [navigate]);
    const members: UseQueryResult<MembersList> = useMembers();
    return <PlanTab cardResult={search.card} onCardHandled={clear} peopleCount={members.data?.members.length ?? 1} />;
}

function WhatsAppRoute(): ReactElement {
    const billing: BillingState = useBilling();
    const calendarAccess: FeatureAccess = billing.featureState('calendar');
    const calendar: UseQueryResult<ConnectionView> = useCalendarConnection(calendarAccess === 'available' || calendarAccess === 'paused');
    return <WhatsAppTab calendarConnected={calendar.data?.status === CONNECTION_STATUS.active} />;
}

function CalendarRoute(): ReactElement {
    const search: CalendarSearch = Route.useSearch();
    const navigate: UseNavigateResult<'/settings/$tab'> = useNavigate({ from: '/settings/$tab' });
    const clear = useCallback((): void => {
        void navigate({ search: {}, replace: true });
    }, [navigate]);
    return <CalendarTab returned={{ connected: search.connected !== undefined, error: search.error }} onReturnHandled={clear} />;
}

function SettingsTabRoute(): ReactElement | null {
    const { tab }: { tab: string } = Route.useParams();
    const { context, ready }: SettingsContextState = useSettingsContext();
    const resolved: SettingsTabId = resolveSettingsTab(tab, context);
    useTrackSettingsViewed(resolved, ready);
    if (!ready) {
        return null;
    }
    if (resolved !== tab) {
        return <Navigate to="/settings/$tab" params={{ tab: resolved }} replace />;
    }
    return TAB_CONTENT[resolved]();
}

export const Route = createFileRoute('/_auth/_app/settings/$tab')({
    validateSearch: layoutSearchSchema.extend(calendarSearchSchema.shape).extend(billingSearchSchema.shape),
    component: SettingsTabRoute
});
