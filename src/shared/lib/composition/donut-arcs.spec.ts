import { describe, expect, it } from 'vitest';
import { donutArcs, shareOf, type DonutArc } from './donut-arcs';

describe('donutArcs', () => {
    it('divide a volta pela fatia de cada valor, com o vão entre elas', () => {
        const arcs: readonly DonutArc[] = donutArcs([1, 3], 100, 2);

        expect(arcs).toEqual([
            { start: 1, length: 23 },
            { start: 26, length: 73 }
        ]);
    });

    it('uma fatia só fecha a volta sem vão', () => {
        expect(donutArcs([0, 5], 100, 2)).toEqual([
            { start: 0, length: 0 },
            { start: 0, length: 100 }
        ]);
    });

    it('fatia minúscula ainda aparece', () => {
        const arcs: readonly DonutArc[] = donutArcs([1, 10000], 100, 2);

        expect(arcs[0]?.length).toBe(0.75);
    });

    it('sem valor nenhum não desenha nada', () => {
        expect(donutArcs([0, 0], 100, 2)).toEqual([
            { start: 0, length: 0 },
            { start: 0, length: 0 }
        ]);
    });

    it('shareOf protege o total zero', () => {
        expect(shareOf(5, 0)).toBe(0);
        expect(shareOf(1, 4)).toBe(0.25);
    });
});
