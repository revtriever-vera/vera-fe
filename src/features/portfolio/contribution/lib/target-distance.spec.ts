import { describe, expect, it } from 'vitest';
import { assetClass, defaultClasses, emptyOverview, sampleOverview } from '../../../../../test/fixtures/portfolio';
import type { AssetClassView, Overview } from '../../types';
import { targetDistanceRows, type TargetDistanceRow } from './target-distance';

function ids(rows: readonly TargetDistanceRow[]): readonly string[] {
    return rows.map((row: TargetDistanceRow): string => row.classId);
}

describe('targetDistanceRows', () => {
    it('ordena da classe mais longe da meta para a mais perto', () => {
        const rows: readonly TargetDistanceRow[] = targetDistanceRows(defaultClasses().data, sampleOverview());

        expect(ids(rows).slice(0, 3)).toEqual(['class-cripto', 'class-rf-ipca', 'class-acoes-eua']);
        expect(rows[0]?.distance?.deviationBps).toBeGreaterThan(0);
        expect(rows[1]?.distance?.gapMinor).toBeGreaterThan(0);
    });

    it('esconde a classe sem meta e sem valor', () => {
        const base: Overview = sampleOverview();
        const overview: Overview = {
            ...base,
            classes: [...base.classes, { ...base.classes[0], classId: 'vazia', targetBps: 0, shareBps: 0, deviationBps: 0, gapMinor: 0 }]
        } as Overview;

        expect(ids(targetDistanceRows(defaultClasses().data, overview))).not.toContain('vazia');
    });

    it('sem ativos, mostra só as metas na ordem das classes', () => {
        const classes: AssetClassView[] = [...defaultClasses().data, assetClass({ id: 'sem-meta', targetBps: 0 })];
        const rows: readonly TargetDistanceRow[] = targetDistanceRows(classes, emptyOverview());

        expect(rows).toHaveLength(8);
        expect(rows[0]).toMatchObject({ classId: 'class-rf-pos', targetBps: 2000, distance: null });
    });

    it('sem a visão geral, cai para as metas', () => {
        expect(targetDistanceRows(defaultClasses().data, undefined).every((row: TargetDistanceRow): boolean => row.distance === null)).toBe(
            true
        );
    });
});
