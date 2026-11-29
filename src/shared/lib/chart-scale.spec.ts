import { describe, expect, it } from 'vitest';
import { nearestIndex, nearestSlot, niceCeiling, percentOf, PLOT_HEIGHT, PLOT_WIDTH, slotCenter, xAt, yAt, yInRange } from './chart-scale';

describe('niceCeiling', () => {
    it('arredonda para cima num número redondo', () => {
        expect(niceCeiling(0)).toBe(1);
        expect(niceCeiling(87)).toBe(100);
        expect(niceCeiling(1_830_000)).toBe(2_000_000);
        expect(niceCeiling(2_100)).toBe(2_500);
        expect(niceCeiling(41_000)).toBe(50_000);
    });
});

describe('posições no gráfico', () => {
    it('distribui os pontos de ponta a ponta e centraliza um ponto só', () => {
        expect(xAt(0, 3)).toBe(0);
        expect(xAt(2, 3)).toBe(PLOT_WIDTH);
        expect(xAt(0, 1)).toBe(PLOT_WIDTH / 2);
        expect(slotCenter(0, 4)).toBe(PLOT_WIDTH / 8);
    });

    it('o zero fica embaixo e o máximo em cima', () => {
        expect(yAt(0, 100)).toBe(PLOT_HEIGHT);
        expect(yAt(100, 100)).toBe(0);
        expect(percentOf(250, 1000)).toBe('25%');
    });

    it('acha o ponto e a coluna mais perto do dedo', () => {
        expect(nearestIndex(0.49, 3)).toBe(1);
        expect(nearestIndex(-1, 3)).toBe(0);
        expect(nearestIndex(0.5, 1)).toBe(0);
        expect(nearestSlot(0.99, 4)).toBe(3);
        expect(nearestSlot(1, 4)).toBe(3);
        expect(nearestSlot(0.3, 4)).toBe(1);
    });
});

describe('yInRange', () => {
    it('põe o mínimo embaixo, o máximo em cima e o zero no meio', () => {
        expect(yInRange(-100, -100, 300)).toBe(PLOT_HEIGHT);
        expect(yInRange(300, -100, 300)).toBe(0);
        expect(yInRange(0, -100, 300)).toBe(PLOT_HEIGHT * 0.75);
    });

    it('sem intervalo, fica embaixo', () => {
        expect(yInRange(5, 5, 5)).toBe(PLOT_HEIGHT);
    });
});
