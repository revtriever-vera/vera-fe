import { describe, expect, it } from 'vitest';
import { sampleOverview } from '../../../../../test/fixtures/portfolio';
import type { Overview, OverviewClass } from '../../types';
import { buildOverviewViewModel, type ClassRow, type OverviewViewModel } from './overview-view-model';

describe('buildOverviewViewModel', () => {
    it('mantém a ordem da API', () => {
        const model: OverviewViewModel = buildOverviewViewModel(sampleOverview());

        expect(model.rows.map((row: ClassRow): string => row.classId)).toEqual(
            sampleOverview().classes.map((item: OverviewClass) => item.classId)
        );
    });

    it('a meta em valor é o valor atual mais a lacuna', () => {
        const row: ClassRow | undefined = buildOverviewViewModel(sampleOverview()).rows[5];

        expect(row?.targetValueMinor).toBe(44327510);
    });

    it('marca como esmaecida só a classe sem valor e sem meta', () => {
        const overview: Overview = sampleOverview();
        const classes: OverviewClass[] = overview.classes.map((item: OverviewClass, index: number): OverviewClass =>
            index === 0 ? { ...item, valueMinor: 0, targetBps: 0 } : index === 1 ? { ...item, valueMinor: 0 } : item
        );

        const rows: readonly ClassRow[] = buildOverviewViewModel({ ...overview, classes }).rows;

        expect(rows.map((row: ClassRow): boolean => row.dimmed).slice(0, 3)).toEqual([true, false, false]);
    });
});
