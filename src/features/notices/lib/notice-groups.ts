export const NOTICE_GROUP: {
    readonly weeklySummary: 'weekly_summary';
    readonly incomeMaturity: 'income_maturity';
    readonly bills: 'bills';
    readonly goals: 'goals';
    readonly portfolioEvents: 'portfolio_events';
    readonly monthlyReview: 'monthly_review';
} = {
    weeklySummary: 'weekly_summary',
    incomeMaturity: 'income_maturity',
    bills: 'bills',
    goals: 'goals',
    portfolioEvents: 'portfolio_events',
    monthlyReview: 'monthly_review'
} as const;

export type KnownNoticeGroup = (typeof NOTICE_GROUP)[keyof typeof NOTICE_GROUP];

const KNOWN: ReadonlySet<string> = new Set<string>(Object.values(NOTICE_GROUP));

export function isKnownNoticeGroup(key: string): key is KnownNoticeGroup {
    return KNOWN.has(key);
}
