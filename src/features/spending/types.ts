import type { ApiPaths } from '@/shared/lib/api/api-paths';

type Json<Operation> = Operation extends { responses: infer Responses }
    ? Responses extends { 200: { content: { 'application/json': infer Body } } }
        ? Body
        : Responses extends { 201: { content: { 'application/json': infer Body } } }
          ? Body
          : never
    : never;

export type CategoriesResponse = Json<ApiPaths['/spending/categories']['get']>;
export type CategoryView = CategoriesResponse['categories'][number];
export type IconKey = CategoryView['icon'];
export type CategoryKind = CategoryView['kind'];
export type CategoryFlexibility = NonNullable<CategoryView['flexibility']>;
export type CreateCategoryBody = NonNullable<ApiPaths['/spending/categories']['post']['requestBody']>['content']['application/json'];
export type UpdateCategoryBody = NonNullable<ApiPaths['/spending/categories/{id}']['patch']['requestBody']>['content']['application/json'];

export type RulesResponse = Json<ApiPaths['/spending/rules']['get']>;
export type RuleView = RulesResponse['rules'][number];
export type CreateRuleBody = NonNullable<ApiPaths['/spending/rules']['post']['requestBody']>['content']['application/json'];
export type RuleResult = Json<ApiPaths['/spending/rules']['post']>;
export type RulePreview = Json<ApiPaths['/spending/rules/preview']['post']>;
export type RuleMatchType = RuleView['matchType'];
export type RuleAppliesTo = RuleView['appliesTo'];
export type UpdateRuleBody = NonNullable<ApiPaths['/spending/rules/{id}']['patch']['requestBody']>['content']['application/json'];
export type Recategorized = Json<ApiPaths['/spending/rules/{id}']['delete']>;
export type RulePreviewInput = NonNullable<ApiPaths['/spending/rules/preview']['post']['requestBody']>['content']['application/json'];

export type TransactionsResponse = Json<ApiPaths['/spending/transactions']['get']>;
export type TransactionView = TransactionsResponse['data'][number];
export type TransactionsQuery = NonNullable<ApiPaths['/spending/transactions']['get']['parameters']['query']>;
export type CategorySource = TransactionView['categorySource'];
export type TransactionSource = TransactionView['source'];
export type RecategorizeBody = NonNullable<ApiPaths['/spending/transactions/{id}']['patch']['requestBody']>['content']['application/json'];
export type RecategorizeResult = Json<ApiPaths['/spending/transactions/{id}']['patch']>;
export type UncategorizedCount = Json<ApiPaths['/spending/transactions/uncategorized-count']['get']>;
export type UncategorizedGroups = Json<ApiPaths['/spending/transactions/uncategorized-groups']['get']>;
export type UncategorizedGroup = UncategorizedGroups['groups'][number];
export type CategorizeGroupBody = NonNullable<
    ApiPaths['/spending/transactions/uncategorized-groups/categorize']['post']['requestBody']
>['content']['application/json'];
export type CategorizeGroupResult = Json<ApiPaths['/spending/transactions/uncategorized-groups/categorize']['post']>;

export type AccountsResponse = Json<ApiPaths['/spending/accounts']['get']>;
export type AccountView = AccountsResponse['accounts'][number];

export type MonthlySummary = Json<ApiPaths['/spending/summary']['get']>;
export type MonthlySurplus = NonNullable<MonthlySummary['surplus']>;
export type SurplusEntry = MonthlySurplus['entries'][number];
export type SurplusReason = MonthlySurplus['reasons'][number];
export type SurplusEntryKind = SurplusEntry['kind'];
export type SurplusCardIssue = NonNullable<SurplusEntry['cardIssue']>;
export type SurplusCoverage = MonthlySurplus['coverage'];
export type CoverageChangeBody = NonNullable<
    ApiPaths['/spending/summary/coverage']['put']['requestBody']
>['content']['application/json'];
export type CoverageResult = Json<ApiPaths['/spending/summary/coverage']['put']>;
export type SummaryCategoryRow = MonthlySummary['categories'][number];
export type SpendingSettings = Json<ApiPaths['/spending/settings']['get']>;
export type UpdateSpendingSettings = NonNullable<ApiPaths['/spending/settings']['put']['requestBody']>['content']['application/json'];
export type IncomeMode = SpendingSettings['incomeMode'];

export type CutsResponse = Json<ApiPaths['/spending/cuts']['get']>;
export type CutSuggestion = CutsResponse['suggestions'][number];
export type CutsStatus = CutsResponse['status'];

export type ConnectionsResponse = Json<ApiPaths['/spending/connections']['get']>;
export type ConnectionView = ConnectionsResponse['connections'][number];

export type ImportsResponse = Json<ApiPaths['/spending/imports']['get']>;
export type ImportView = ImportsResponse['data'][number];
export type ImportFormat = ImportView['format'];
export type ImportPreview = Json<ApiPaths['/spending/imports/preview']['post']>;
export type ImportCreated = Json<ApiPaths['/spending/imports']['post']>;
export type SimilarTransaction = NonNullable<ImportCreated['similar']>[number];
export type ImportRejection = ImportCreated['rejections'][number];
export type ImportRejectionReason = ImportRejection['reason'];
export type ImportStatus = ImportView['status'];
export type ImportRemoved = Json<ApiPaths['/spending/imports/{id}']['delete']>;
export type ImportsQuery = NonNullable<ApiPaths['/spending/imports']['get']['parameters']['query']>;
export type AccountKind = AccountView['kind'];

export type CategoryTone = 'flexible' | 'fixed' | 'uncategorized' | 'income' | 'transfer';

export const CATEGORY_KIND = {
    expense: 'expense',
    income: 'income',
    transfer: 'transfer'
} as const;

export const INCOME_MODES = ['transactions', 'declared'] as const satisfies readonly IncomeMode[];

export const TRANSACTION_SOURCE = {
    manual: 'manual'
} as const satisfies Readonly<Record<string, TransactionSource>>;

export const SPENDING_CURRENCY: string = 'BRL';

export const FLEXIBILITY = {
    fixed: 'fixed',
    flexible: 'flexible'
} as const;

export const ICON_KEYS = [
    'Home',
    'BookOpen',
    'HeartPulse',
    'Wrench',
    'Landmark',
    'ShoppingCart',
    'UtensilsCrossed',
    'Car',
    'Film',
    'Repeat',
    'ShoppingBag',
    'CircleEllipsis',
    'TrendingUp',
    'PlusCircle',
    'ArrowLeftRight',
    'CreditCard',
    'PiggyBank',
    'Coffee',
    'Dumbbell',
    'PawPrint',
    'Plane',
    'Gift',
    'Baby',
    'Briefcase'
] as const satisfies readonly IconKey[];

export const RULE_APPLIES_TO = ['out', 'in', 'any'] as const satisfies readonly RuleAppliesTo[];

export const CREATABLE_RULE_TYPES = ['contains', 'description'] as const satisfies readonly RuleMatchType[];

export const CREATABLE_CATEGORY_KINDS = ['expense', 'income'] as const satisfies readonly CreateCategoryBody['kind'][];

export const CATEGORY_NAME_MAX_LENGTH: number = 40;

export const RULE_PATTERN_MIN_LENGTH: number = 2;

export const RULE_PATTERN_MAX_LENGTH: number = 80;

export const SYSTEM_CATEGORY_KEYS = [
    'housing',
    'education',
    'health',
    'home_services',
    'taxes_fees',
    'groceries',
    'eating_out',
    'transport',
    'leisure',
    'subscriptions',
    'shopping',
    'other_expenses',
    'income',
    'other_income',
    'own_transfer',
    'card_payment',
    'investments'
] as const;

export type SystemCategoryKey = (typeof SYSTEM_CATEGORY_KEYS)[number];
