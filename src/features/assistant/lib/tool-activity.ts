export type ToolActivity = 'help' | 'screens' | 'study' | 'spending' | 'portfolio' | 'netWorth' | 'goals' | 'market' | 'proposal';

const ACTIVITIES: Readonly<Record<string, ToolActivity>> = {
    help_search: 'help',
    where_is: 'screens',
    study_search: 'study',
    study_for_me: 'study',
    spending_month_summary: 'spending',
    spending_by_category: 'spending',
    spending_cuts: 'spending',
    list_categories: 'spending',
    recurring_overview: 'spending',
    portfolio_overview: 'portfolio',
    concentration_overview: 'portfolio',
    contribution_suggestion: 'portfolio',
    fixed_income_maturities: 'portfolio',
    fixed_income_vs_benchmark: 'portfolio',
    self_sustain: 'portfolio',
    net_worth_overview: 'netWorth',
    goals_overview: 'goals',
    market_benchmarks: 'market',
    asset_lookup: 'market',
    fund_performance: 'market',
    portfolio_news: 'market',
    goal_create: 'proposal',
    transaction_categorize: 'proposal',
    transaction_create: 'proposal'
};

export function toolActivityOf(tool: string | null): ToolActivity | null {
    return tool === null ? null : (ACTIVITIES[tool] ?? null);
}
