import { describe, expect, it } from 'vitest';
import { pendingPathOf } from './pending-path';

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
        ['setup.goal', '/spending/cuts'],
        ['setup.unknownStep', '/settings/modules']
    ])('%s leva a %s', (key: string, path: string) => {
        expect(pendingPathOf(key)).toBe(path);
    });
});
