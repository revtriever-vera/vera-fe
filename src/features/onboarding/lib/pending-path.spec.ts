import { describe, expect, it } from 'vitest';
import { pendingLinkOf, pendingPathOf } from './pending-path';

describe('pendingPathOf', () => {
    it.each([
        ['setup.modules', '/settings/modules'],
        ['setup.sources', '/portfolio/assets'],
        ['setup.b3File', '/portfolio/assets'],
        ['setup.bankFixed', '/portfolio/assets'],
        ['setup.cryptoPrint', '/portfolio/assets'],
        ['setup.target', '/portfolio/targets'],
        ['setup.spendPath', '/spending/connections'],
        ['setup.statement', '/spending/connections'],
        ['setup.pluggySecret', '/spending/connections'],
        ['setup.pluggyWidget', '/spending/connections'],
        ['setup.statementBank', '/spending/connections'],
        ['spending.transactions', '/spending/connections'],
        ['spending.statement', '/spending/connections'],
        ['spending.statementFormat', '/spending/connections'],
        ['spending.uncategorized', '/spending/transactions'],
        ['spending.somethingNew', '/spending/connections'],
        ['setup.goal', '/spending/cuts'],
        ['setup.unknownStep', '/settings/modules'],
        ['portfolio.target', '/portfolio/targets'],
        ['portfolio.manual', '/portfolio/assets'],
        ['portfolio.b3Negotiation', '/portfolio/assets'],
        ['portfolio.b3Movement', '/portfolio/assets'],
        ['portfolio.b3Reports', '/portfolio/assets'],
        ['portfolio.foreignFile', '/portfolio/assets'],
        ['portfolio.foreignManual', '/portfolio/assets'],
        ['portfolio.c6', '/portfolio/assets'],
        ['portfolio.cryptoFile', '/portfolio/assets'],
        ['portfolio.cryptoPrint', '/portfolio/assets'],
        ['portfolio.cryptoManual', '/portfolio/assets'],
        ['portfolio.noteManual', '/portfolio/assets']
    ])('%s leva a %s', (key: string, path: string) => {
        expect(pendingPathOf(key)).toBe(path);
    });
});

describe('pendingLinkOf', () => {
    it('as transações sem categoria abrem a lista filtrada', () => {
        expect(pendingLinkOf('spending.uncategorized')).toEqual({ to: '/spending/transactions', search: { uncategorized: true } });
    });

    it('as outras pendências levam só ao caminho', () => {
        expect(pendingLinkOf('spending.statement')).toEqual({ to: '/spending/connections' });
    });
});
