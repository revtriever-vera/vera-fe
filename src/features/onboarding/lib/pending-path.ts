import {
    PENDING_KEY_PREFIX,
    PENDING_PATHS,
    PORTFOLIO_STEPS,
    SPENDING_PENDING_PREFIX,
    SPENDING_STEPS,
    UNCATEGORIZED_PENDING_KEY,
    type PendingLink
} from '../types';

const STEP_PATHS: Readonly<Record<string, string>> = {
    modules: PENDING_PATHS.modules,
    explain: PENDING_PATHS.modules,
    target: PENDING_PATHS.targets,
    goal: PENDING_PATHS.cuts,
    pluggySecret: PENDING_PATHS.connections,
    pluggyWidget: PENDING_PATHS.connections,
    pluggyRange: PENDING_PATHS.connections,
    'portfolio.target': PENDING_PATHS.targets,
    'spending.transactions': PENDING_PATHS.connections,
    'spending.statement': PENDING_PATHS.connections,
    'spending.statementFormat': PENDING_PATHS.connections,
    [UNCATEGORIZED_PENDING_KEY]: PENDING_PATHS.transactions
};

const PORTFOLIO_PENDING_PREFIX: string = 'portfolio.';

const MORE_PORTFOLIO_STEPS: ReadonlySet<string> = new Set<string>(['b3Movement', 'extBroker', 'cryptoExchange', 'cryptoPrint']);

function stepOf(key: string): string {
    return key.startsWith(PENDING_KEY_PREFIX) ? key.slice(PENDING_KEY_PREFIX.length) : key;
}

export function pendingPathOf(key: string): string {
    const step: string = stepOf(key);
    const known: string | undefined = STEP_PATHS[step];
    if (known !== undefined) {
        return known;
    }
    if (SPENDING_STEPS.includes(step) || step.startsWith(SPENDING_PENDING_PREFIX)) {
        return PENDING_PATHS.connections;
    }
    const portfolio: boolean =
        PORTFOLIO_STEPS.includes(step) || MORE_PORTFOLIO_STEPS.has(step) || step.startsWith(PORTFOLIO_PENDING_PREFIX);
    return portfolio ? PENDING_PATHS.portfolio : PENDING_PATHS.modules;
}

export function pendingLinkOf(key: string): PendingLink {
    const to: string = pendingPathOf(key);
    return key === UNCATEGORIZED_PENDING_KEY ? { to, search: { uncategorized: true } } : { to };
}
