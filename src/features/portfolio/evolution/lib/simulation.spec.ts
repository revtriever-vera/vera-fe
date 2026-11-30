import { describe, expect, it } from 'vitest';
import { buildingEvolution, readyEvolution, simulatedEvolution, simulation } from '../../../../../test/fixtures/evolution';
import type { Evolution, Simulation } from '../types';
import { nearestStop, readySimulation, simulatedPath, simulationOf, simulationStops, valueRange, type SimulationStop } from './simulation';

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

describe('escala da simulação', () => {
    it('a faixa de valores tem folga e não desce de zero', () => {
        const evolution: Evolution = simulatedEvolution();
        const stops: readonly SimulationStop[] = simulationStops(evolution, evolution.simulation as Simulation);

        expect(valueRange(stops)).toEqual({ min: 10_884_000, max: 11_716_000 });
        expect(valueRange([])).toEqual({ min: 0, max: 1 });
        expect(simulatedPath(stops, valueRange(stops))).toMatch(/^M0,\d+(\.\d+)? L/);
    });

    it('o toque escolhe a data mais perto', () => {
        const evolution: Evolution = simulatedEvolution();
        const stops: readonly SimulationStop[] = simulationStops(evolution, evolution.simulation as Simulation);

        expect(nearestStop(0, stops)).toBe(0);
        expect(nearestStop(1, stops)).toBe(13);
    });
});
