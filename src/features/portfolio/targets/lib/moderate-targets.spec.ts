import { describe, expect, it } from 'vitest';
import { assetClass, defaultClasses } from '../../../../../test/fixtures/portfolio';
import type { AssetClassView } from '../../types';
import { hasNoTargets, moderateFormValues } from './moderate-targets';

describe('moderateFormValues', () => {
    it('devolve a meta moderada das classes padrão, na ordem das classes', () => {
        const zeroed: AssetClassView[] = defaultClasses().data.map((item: AssetClassView): AssetClassView => ({ ...item, targetBps: 0 }));

        expect(moderateFormValues(zeroed).targets.map((item: { targetBps: number }): number => item.targetBps)).toEqual([
            2000, 800, 1200, 1500, 700, 2500, 800, 500
        ]);
    });

    it('soma as chaves absorvidas por junção e deixa a classe criada pelo usuário em zero', () => {
        const merged: AssetClassView = assetClass({
            id: 'imoveis',
            systemKey: 'fii',
            aliasKeys: ['reits', 'fii'],
            targetBps: 0,
            sortOrder: 1
        });
        const custom: AssetClassView = assetClass({ id: 'prev', systemKey: null, name: 'Previdência', targetBps: 0, sortOrder: 9 });

        expect(moderateFormValues([merged, custom]).targets).toEqual([
            { classId: 'imoveis', targetBps: 1500 },
            { classId: 'prev', targetBps: 0 }
        ]);
    });
});

describe('hasNoTargets', () => {
    it('é verdadeiro só quando toda meta é zero', () => {
        expect(hasNoTargets(defaultClasses().data)).toBe(false);
        expect(hasNoTargets(defaultClasses().data.map((item: AssetClassView): AssetClassView => ({ ...item, targetBps: 0 })))).toBe(true);
    });
});
