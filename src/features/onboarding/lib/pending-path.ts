import { PENDING_KEY_PREFIX, PENDING_PATHS, PORTFOLIO_STEPS, SPENDING_STEPS } from '../types';

const STEP_PATHS: Readonly<Record<string, string>> = {
    modules: PENDING_PATHS.modules,
    explain: PENDING_PATHS.modules,
    target: PENDING_PATHS.targets,
    goal: PENDING_PATHS.cuts,
    'portfolio.target': PENDING_PATHS.targets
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
    if (SPENDING_STEPS.includes(step)) {
        return PENDING_PATHS.connections;
    }
    const portfolio: boolean =
        PORTFOLIO_STEPS.includes(step) || MORE_PORTFOLIO_STEPS.has(step) || step.startsWith(PORTFOLIO_PENDING_PREFIX);
    return portfolio ? PENDING_PATHS.portfolio : PENDING_PATHS.modules;
}
