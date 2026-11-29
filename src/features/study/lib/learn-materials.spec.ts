import { describe, expect, it } from 'vitest';
import { studyMaterial, studySuggestion } from '../../../../test/fixtures/study';
import type { StudyMaterial, StudySuggestion } from '../types';
import { findMaterial, suggestionsWithout } from './learn-materials';

const ITEMS: readonly StudyMaterial[] = [studyMaterial(), studyMaterial({ id: 'cvm-fii' })];

describe('findMaterial', () => {
    it('acha o material pelo id', () => {
        expect(findMaterial(ITEMS, 'cvm-fii')?.id).toBe('cvm-fii');
    });

    it('sem id ou com id que não existe não acha nada', () => {
        expect(findMaterial(ITEMS, undefined)).toBeNull();
        expect(findMaterial(ITEMS, 'nao-existe')).toBeNull();
    });
});

describe('suggestionsWithout', () => {
    const suggestions: readonly StudySuggestion[] = [
        studySuggestion(),
        studySuggestion({ trigger: 'fgc_over_limit', classKey: null, material: studyMaterial() })
    ];

    it('tira das sugestões o material já aberto no topo', () => {
        expect(suggestionsWithout(suggestions, studyMaterial()).map((item: StudySuggestion) => item.material.id)).toEqual(['cvm-fii']);
    });

    it('sem material no topo mantém todas', () => {
        expect(suggestionsWithout(suggestions, null)).toEqual(suggestions);
    });
});
