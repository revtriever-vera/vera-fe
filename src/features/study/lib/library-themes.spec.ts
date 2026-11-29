import { describe, expect, it } from 'vitest';
import { studyMaterial } from '../../../../test/fixtures/study';
import type { StudyMaterial, ThemeGroup } from '../types';
import { availableFilter, groupByTheme, visibleGroups } from './library-themes';

const ITEMS: readonly StudyMaterial[] = [
    studyMaterial({ id: 'a', theme: 'fgc' }),
    studyMaterial({ id: 'b', theme: 'orcamento' }),
    studyMaterial({ id: 'c', theme: 'fgc' })
];

describe('groupByTheme', () => {
    it('agrupa por tema na ordem do catálogo', () => {
        const groups: readonly ThemeGroup[] = groupByTheme(ITEMS);

        expect(groups.map((group: ThemeGroup) => group.theme)).toEqual(['fgc', 'orcamento']);
        expect(groups[0]?.items.map((item: StudyMaterial) => item.id)).toEqual(['a', 'c']);
    });

    it('sem material não tem grupo', () => {
        expect(groupByTheme([])).toEqual([]);
    });
});

describe('visibleGroups', () => {
    const groups: readonly ThemeGroup[] = groupByTheme(ITEMS);

    it('todos os temas mostra todos os grupos', () => {
        expect(visibleGroups(groups, 'all')).toEqual(groups);
    });

    it('um tema mostra só o grupo dele', () => {
        expect(visibleGroups(groups, 'orcamento').map((group: ThemeGroup) => group.theme)).toEqual(['orcamento']);
    });
});

describe('availableFilter', () => {
    const groups: readonly ThemeGroup[] = groupByTheme(ITEMS);

    it('aceita um tema que tem material', () => {
        expect(availableFilter(groups, 'orcamento')).toBe('orcamento');
    });

    it('volta para todos os temas com um tema sem material, desconhecido ou vazio', () => {
        expect(availableFilter(groups, 'dividas')).toBe('all');
        expect(availableFilter(groups, 'qualquer')).toBe('all');
        expect(availableFilter(groups, null)).toBe('all');
    });
});
