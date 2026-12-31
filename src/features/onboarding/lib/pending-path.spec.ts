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
        ['setup.spendPath', '/settings/banks'],
        ['setup.bankConnect', '/settings/banks'],
        ['setup.pluggySecret', '/settings/banks'],
        ['setup.pluggyWidget', '/settings/banks'],
        ['setup.pluggyRange', '/settings/banks'],
        ['setup.statement', '/settings/banks'],
        ['setup.statementBank', '/settings/banks'],
        ['spending.transactions', '/settings/banks'],
        ['spending.statement', '/settings/banks'],
        ['spending.statementFormat', '/settings/banks'],
        ['spending.uncategorized', '/spending/transactions'],
        ['spending.somethingNew', '/settings/banks'],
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
        expect(pendingLinkOf('setup.bankConnect')).toEqual({ to: '/settings/banks' });
        expect(pendingLinkOf('spending.statement')).toEqual({ to: '/settings/banks' });
    });
});
