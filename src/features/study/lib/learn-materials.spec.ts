import { describe, expect, it } from 'vitest';
import { studyMaterial } from '../../../../test/fixtures/study';
import type { StudyMaterial } from '../types';
import { findMaterial } from './learn-materials';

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
