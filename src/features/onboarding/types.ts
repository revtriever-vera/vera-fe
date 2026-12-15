import type { paths } from '@/shared/lib/api/schema';

export type OnboardingState = paths['/onboarding']['get']['responses']['200']['content']['application/json'];
export type OnboardingStatus = OnboardingState['status'];
export type OnboardingScript = NonNullable<OnboardingState['script']>;
export type ScriptPending = OnboardingScript['pending'][number];

export type OnboardingConversation = paths['/onboarding/conversation']['get']['responses']['200']['content']['application/json'];
export type ConversationMessage = OnboardingConversation['messages'][number];
export type ConversationPayload = NonNullable<ConversationMessage['payload']>;
export type ConversationChip = NonNullable<ConversationPayload['chips']>[number];
export type ConversationCard = NonNullable<ConversationPayload['card']>;
export type ConversationCardType = ConversationCard['type'];
export type EvolutionPreviewCard = Extract<ConversationCard, { type: 'evolutionPreview' }>;
export type ConversationModules = OnboardingConversation['modules'];
export type ConversationPending = OnboardingConversation['pending'][number];
export type ConversationAction = paths['/onboarding/conversation/actions']['post']['requestBody']['content']['application/json'];
export type PositionPreview =
    paths['/onboarding/conversation/positions/preview']['post']['responses']['200']['content']['application/json'];
export type PreviewRow = PositionPreview['positions'][number];
export type ConfirmedPosition = NonNullable<ConversationAction['positions']>[number];
export type ConversationActionType = ConversationAction['type'];
export type ConversationFileBody = paths['/onboarding/conversation/files']['post']['requestBody']['content']['multipart/form-data'];
export type ConversationModule = NonNullable<ConversationFileBody['enableModule']>;

export interface ConversationFileInput {
    readonly file: File;
    readonly modelConsent?: boolean;
    readonly enableModule?: ConversationModule;
}

export const MAX_FILE_BYTES = 10 * 1024 * 1024;

export type PortfolioSourceId = NonNullable<ConversationAction['sources']>[number];
export const PORTFOLIO_SOURCE_IDS: readonly PortfolioSourceId[] = ['b3', 'ext', 'crypto', 'bank'];

export const CONVERSATION_STATUS = {
    active: 'active',
    paused: 'paused',
    done: 'done'
} as const satisfies Record<string, OnboardingConversation['status']>;

export const MESSAGE_ROLE = {
    vera: 'vera',
    person: 'person',
    system: 'system'
} as const satisfies Record<string, ConversationMessage['role']>;

export const ONBOARDING_PATHS = {
    root: '/onboarding'
} as const;

export const HOME_PATH: string = '/';

export const NET_WORTH_PATH: string = '/net-worth';

export const MODULE_HOME_PATHS = {
    portfolio: '/net-worth',
    spending: '/spending'
} as const;

export const WELCOME_STEPS: readonly string[] = ['modules', 'explain'];

export const PORTFOLIO_STEPS: readonly string[] = ['sources', 'b3File', 'extFile', 'cryptoFile', 'bankFixed', 'target'];

export const SPENDING_STEPS: readonly string[] = [
    'spendPath',
    'pluggySecret',
    'pluggyWidget',
    'pluggyRange',
    'statementBank',
    'statement',
    'goal'
];

export const CLOSING_STEPS: readonly string[] = ['aiConsent'];

export const EXIT_SCREENS = {
    targets: 'targets'
} as const satisfies Record<string, NonNullable<OnboardingConversation['exitScreen']>>;

export const INCOME_CARD = 'income' as const satisfies ConversationCardType;

export const INCOME_CURRENCY: string = 'BRL';

export const MAX_INCOME_MINOR: number = 1_000_000_000_000;

export const SPENDING_PENDING_PREFIX: string = 'spending.';

export const UNCATEGORIZED_PENDING_KEY: string = 'spending.uncategorized';

export const MODULES_PENDING_KEY: string = 'setup.modules';

export const PENDING_KEY_PREFIX: string = 'setup.';

export const PENDING_PATHS = {
    modules: '/settings/modules',
    portfolio: '/portfolio/assets',
    targets: '/portfolio/targets',
    connections: '/spending/connections',
    cuts: '/spending/cuts',
    transactions: '/spending/transactions'
} as const;

export interface PendingLink {
    readonly to: string;
    readonly search?: { readonly uncategorized: true };
}

export const PROGRESS_SEGMENTS = ['modules', 'portfolio', 'spending', 'done'] as const;
export type ProgressSegment = (typeof PROGRESS_SEGMENTS)[number];

export const SEGMENT_STATE = {
    current: 'current',
    done: 'done',
    off: 'off',
    ahead: 'ahead'
} as const;
export type SegmentState = (typeof SEGMENT_STATE)[keyof typeof SEGMENT_STATE];
