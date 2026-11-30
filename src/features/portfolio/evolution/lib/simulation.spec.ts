import { describe, expect, it } from 'vitest';
import { buildingEvolution, readyEvolution, simulatedEvolution, simulation } from '../../../../../test/fixtures/evolution';
import type { Evolution, Simulation, SimulationPoint } from '../types';
import type { BarSlot } from './evolution-paths';
import {
    barCount,
    insetStops,
    nearestStop,
    readySimulation,
    realTotals,
    simulationOf,
    simulationSeries,
    simulationSlots,
    simulationStops,
    slotRatio,
    type SimulationStop
} from './simulation';

function withoutField(): Evolution {
    const { simulation: _ignored, ...old }: Evolution = readyEvolution();
    return old as Evolution;
}

describe('simulationOf e readySimulation', () => {
    it('a resposta antiga, sem o campo, não tem simulação', () => {
        expect(simulationOf(withoutField())).toBeNull();
        expect(readySimulation(withoutField())).toBeNull();
        expect(readySimulation(undefined)).toBeNull();
    });

    it('só a simulação pronta e com pontos vira o gráfico semanal', () => {
        expect(readySimulation(simulatedEvolution())).not.toBeNull();
        expect(readySimulation(simulatedEvolution({ status: 'building' }))).toBeNull();
        expect(readySimulation(simulatedEvolution({ points: [] }))).toBeNull();
        expect(readySimulation({ ...buildingEvolution(), simulation: simulation() })).toBeNull();
    });
});

describe('simulationStops', () => {
    it('as semanas e as fotos reais em ordem de data, e o hoje junta os dois', () => {
        const evolution: Evolution = simulatedEvolution();
        const stops: readonly SimulationStop[] = simulationStops(evolution, evolution.simulation as Simulation);

        expect(stops.map((stop: SimulationStop): string => `${stop.kind}:${stop.date}`).slice(7, 10)).toEqual([
            'week:2026-10-30',
            'real:2026-10-31',
            'week:2026-11-06'
        ]);
        expect(stops).toHaveLength(14);
        const today: SimulationStop = stops.at(-1) as SimulationStop;
        expect(today.kind).toBe('today');
        expect(today.ratio).toBe(1);
        expect(today.real?.totalMinor).toBe(11_600_000);
        expect(today.simulated?.totalMinor).toBe(11_600_000);
        expect(stops[0]?.ratio).toBe(0);
    });

    it('uma foto real antes da janela fica de fora', () => {
        const evolution: Evolution = { ...readyEvolution(), simulation: simulation() };
        const stops: readonly SimulationStop[] = simulationStops(evolution, simulation());

        expect(stops.filter((stop: SimulationStop): boolean => stop.kind === 'real')).toHaveLength(0);
    });
});

describe('barras da simulação', () => {
    it('uma barra por semana e a de hoje, com recuo nas pontas; hoje usa a divisão real', () => {
        const evolution: Evolution = simulatedEvolution();
        const stops: readonly SimulationStop[] = insetStops(simulationStops(evolution, evolution.simulation as Simulation));
        const slots: readonly BarSlot[] = simulationSlots(stops);
        const today: BarSlot | undefined = slots.at(-1);

        expect(slots).toHaveLength(barCount(stops));
        expect(slots.filter((slot: BarSlot): boolean => slot.simulated)).toHaveLength(slots.length - 1);
        expect(today?.simulated).toBe(false);
        expect(today?.values.map((value: { valueMinor: number }): number => value.valueMinor)).toEqual([4_600_000, 7_000_000]);
        expect(stops[0]?.ratio).toBeGreaterThan(0);
        expect(stops.at(-1)?.ratio).toBeLessThan(1);
        expect(slotRatio(0.5, 4)).toBe(0.5);
        expect(realTotals(stops)).toContain(11_600_000);
    });

    it('a classe vazia só da simulação entra na legenda, no fim', () => {
        const evolution: Evolution = simulatedEvolution();
        const base: Simulation = evolution.simulation as Simulation;
        const week: SimulationPoint = base.points[0] as SimulationPoint;
        const loose: Simulation = {
            ...base,
            points: [{ ...week, byClass: [...week.byClass, { classId: null, valueMinor: 10, shareBps: 1 }] }, ...base.points.slice(1)]
        };

        expect(simulationSeries(evolution, base).map((item: { key: string }): string => item.key)).not.toContain('none');
        expect(simulationSeries(evolution, loose).at(-1)?.key).toBe('none');
    });

    it('o toque escolhe a data mais perto', () => {
        const evolution: Evolution = simulatedEvolution();
        const stops: readonly SimulationStop[] = simulationStops(evolution, evolution.simulation as Simulation);

        expect(nearestStop(0, stops)).toBe(0);
        expect(nearestStop(1, stops)).toBe(13);
    });
});
