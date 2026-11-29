import { describe, expect, it } from 'vitest';
import { studyCatalog, studyMaterial } from '../../../../test/fixtures/study';
import type { StudyMaterial } from '../types';
import { pickMaterials } from './pick-materials';

function ids(items: readonly StudyMaterial[]): readonly string[] {
    return items.map((item: StudyMaterial): string => item.id);
}

describe('pickMaterials', () => {
    it('escolhe pelo gatilho, na ordem do catálogo', () => {
        expect(ids(pickMaterials(studyCatalog(), { trigger: 'fgc_over_limit', classKey: null }))).toEqual(['b3-fgc']);
    });

    it('com gatilho e classe, põe primeiro o material da classe', () => {
        expect(ids(pickMaterials(studyCatalog(), { trigger: 'maturity_soon', classKey: 'rf_ipca' }))).toEqual([
            'td-ipca',
            'b3-vender-antes'
        ]);
    });

    it('com gatilho e classe sem material próprio, mantém a ordem do catálogo', () => {
        expect(ids(pickMaterials(studyCatalog(), { trigger: 'maturity_soon', classKey: 'rf_pos' }))).toEqual([
            'b3-vender-antes',
            'td-ipca'
        ]);
    });

    it('só com a classe, escolhe o material da classe com qualquer gatilho', () => {
        expect(ids(pickMaterials(studyCatalog(), { trigger: null, classKey: 'acoes_br' }))).toEqual(['cvm-acoes']);
    });

    it('mostra no máximo dois', () => {
        const items: readonly StudyMaterial[] = [studyMaterial({ id: 'a' }), studyMaterial({ id: 'b' }), studyMaterial({ id: 'c' })];

        expect(ids(pickMaterials(items, { trigger: 'fgc_over_limit', classKey: null }))).toEqual(['a', 'b']);
    });

    it('sem gatilho e sem classe, nada', () => {
        expect(pickMaterials(studyCatalog(), { trigger: null, classKey: null })).toEqual([]);
    });

    it('classe sem material, nada', () => {
        expect(pickMaterials(studyCatalog(), { trigger: null, classKey: 'reits' })).toEqual([]);
    });
});
