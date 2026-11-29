import { http, HttpResponse, type RequestHandler } from 'msw';

type Channel = 'whatsapp' | 'email';

interface GroupState {
    key: string;
    enabled: boolean;
    types: string[];
}

export interface NoticesApiOptions {
    readonly legacy?: boolean;
    readonly channel?: { current: Channel; options: Channel[] } | null;
    readonly pausedUntil?: string | null;
    readonly pauseUntil?: string;
}

const PAUSE_UNTIL: string = '2026-12-06T15:00:00.000Z';

function initialTypes(): Record<string, boolean> {
    return {
        goal_behind: true,
        recurring_due: false,
        recurring_week: true,
        portfolio_ex_date_tomorrow: true,
        portfolio_payment_today: true,
        portfolio_assembly_soon: false,
        fixed_income_maturity_soon: true,
        portfolio_weekly_changes: true,
        portfolio_monthly_review: true
    };
}

function initialGroups(): GroupState[] {
    return [
        { key: 'weekly_summary', enabled: true, types: ['notice_weekly_summary'] },
        { key: 'income_maturity', enabled: true, types: ['fixed_income_maturity_soon', 'portfolio_payment_today'] },
        { key: 'bills', enabled: false, types: ['recurring_due'] },
        { key: 'goals', enabled: true, types: ['goal_behind'] },
        { key: 'portfolio_events', enabled: true, types: ['portfolio_assembly_soon', 'portfolio_ex_date_tomorrow'] },
        { key: 'monthly_review', enabled: true, types: ['portfolio_monthly_review'] }
    ];
}

function legacyHandlers(enabled: Record<string, boolean>): RequestHandler[] {
    return [
        http.get('*/notifications/preferences', () =>
            HttpResponse.json({ items: Object.entries(enabled).map(([type, on]: [string, boolean]) => ({ type, enabled: on })) })
        ),
        http.patch('*/notifications/preferences', async ({ request }) => {
            const body: { type: string; enabled: boolean } = (await request.json()) as { type: string; enabled: boolean };
            enabled[body.type] = body.enabled;
            return HttpResponse.json(body);
        })
    ];
}

function groupedHandlers(enabled: Record<string, boolean>, options: NoticesApiOptions): RequestHandler[] {
    const groups: GroupState[] = initialGroups();
    const state: { pausedUntil: string | null; channel: NoticesApiOptions['channel'] } = {
        pausedUntil: options.pausedUntil ?? null,
        channel: options.channel === undefined ? { current: 'email', options: ['email'] } : options.channel
    };
    const preferences = (): Record<string, unknown> => ({
        items: Object.entries(enabled).map(([type, on]: [string, boolean]) => ({ type, enabled: on })),
        groups,
        pausedUntil: state.pausedUntil,
        ...(state.channel === null ? {} : { channel: state.channel })
    });
    return [
        http.get('*/notifications/preferences', () => HttpResponse.json(preferences())),
        http.patch('*/notifications/groups', async ({ request }) => {
            const body: { key: string; enabled: boolean } = (await request.json()) as { key: string; enabled: boolean };
            const group: GroupState | undefined = groups.find((item: GroupState): boolean => item.key === body.key);
            if (group !== undefined) {
                group.enabled = body.enabled;
            }
            return HttpResponse.json(group ?? { key: body.key, enabled: body.enabled, types: [] });
        }),
        http.patch('*/notifications/channel', async ({ request }) => {
            const body: { channel: Channel } = (await request.json()) as { channel: Channel };
            state.channel = { current: body.channel, options: state.channel?.options ?? ['email'] };
            return HttpResponse.json(state.channel);
        }),
        http.post('*/notifications/pause', () => {
            state.pausedUntil = options.pauseUntil ?? PAUSE_UNTIL;
            return HttpResponse.json({ pausedUntil: state.pausedUntil });
        }),
        http.delete('*/notifications/pause', () => {
            state.pausedUntil = null;
            return HttpResponse.json({ pausedUntil: null });
        })
    ];
}

export function noticesHandlers(options: NoticesApiOptions = {}): RequestHandler[] {
    const enabled: Record<string, boolean> = initialTypes();
    return [
        ...(options.legacy === true
            ? legacyHandlers(enabled)
            : [...legacyHandlers(enabled).slice(1), ...groupedHandlers(enabled, options)]),
        http.post('*/notifications/unsubscribe/:token', () => HttpResponse.json({ type: 'recurring_week' })),
        http.get('*/notifications/feed', () => HttpResponse.json({ items: [], unseen: 0 })),
        http.post('*/notifications/feed/seen', () => HttpResponse.json({ seen: 0 }))
    ];
}
