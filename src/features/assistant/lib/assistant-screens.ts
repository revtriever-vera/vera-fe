type ScreenWithThree =
    'portfolio' | 'targets' | 'contribution' | 'goals' | 'assets' | 'spending' | 'transactions' | 'recurring' | 'cuts' | 'other';

export type AssistantScreen = ScreenWithThree | 'copilot';

export type SuggestionKey =
    `suggestions.${ScreenWithThree}.${'one' | 'two' | 'three'}` | `suggestions.copilot.${'one' | 'two' | 'three' | 'four'}`;

export const COPILOT_PATH: string = '/copilot';

const SCREEN_PREFIXES: readonly (readonly [string, AssistantScreen])[] = [
    [COPILOT_PATH, 'copilot'],
    ['/portfolio/targets', 'targets'],
    ['/portfolio/contribution', 'contribution'],
    ['/portfolio/goals', 'goals'],
    ['/portfolio/assets', 'assets'],
    ['/portfolio', 'portfolio'],
    ['/spending/transactions', 'transactions'],
    ['/spending/recurring', 'recurring'],
    ['/spending/cuts', 'cuts'],
    ['/spending', 'spending']
];

function matchesPrefix(pathname: string, prefix: string): boolean {
    return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function screenOf(pathname: string): AssistantScreen {
    const match: readonly [string, AssistantScreen] | undefined = SCREEN_PREFIXES.find(
        ([prefix]: readonly [string, AssistantScreen]): boolean => matchesPrefix(pathname, prefix)
    );
    return match === undefined ? 'other' : match[1];
}

export function suggestionKeys(screen: AssistantScreen): readonly SuggestionKey[] {
    if (screen === 'copilot') {
        return ['suggestions.copilot.one', 'suggestions.copilot.two', 'suggestions.copilot.three', 'suggestions.copilot.four'];
    }
    return [`suggestions.${screen}.one`, `suggestions.${screen}.two`, `suggestions.${screen}.three`];
}
