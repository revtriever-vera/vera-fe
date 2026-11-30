import type { PeopleState } from '../../lib/people-context';
import type { GoalFormInput } from '../schemas/goal.schema';
import type { GoalView } from '../types';
import { describe, expect, it } from 'vitest';
import { behindTravel, goal, goalHolding } from '../../../../../test/fixtures/goals';
import { createBody, emptyFormValues, formValuesOf, updateBody, type ReserveSource } from './goal-form-values';

const ALONE: PeopleState = { people: [], multi: false };
const PAIR: PeopleState = { people: [], multi: true };
const SELIC: string = '00000000-0000-4000-8000-0000000000c1';
const STOCK: string = '00000000-0000-4000-8000-0000000000d4';
const NO_SOURCE: ReserveSource = { auto: [], dailyKeys: new Set<string>() };
const DAILY_SOURCE: ReserveSource = {
    auto: [{ kind: 'fixed_income', holdingId: SELIC, shareBps: 2500 }],
    dailyKeys: new Set<string>([`fixed_income:${SELIC}`])
};

describe('valores do formulário', () => {
    it('nasce sem prazo, com a Vera escolhendo de onde vem o dinheiro', () => {
        expect(emptyFormValues('emergency_reserve', 'Reserva')).toMatchObject({
            month: '',
            year: '',
            autoSource: true,
            kind: 'emergency_reserve'
        });
        expect(emptyFormValues(null, '').kind).toBeNull();
    });

    it('lê um objetivo existente, com o mês e o ano da data e sem os ativos que não contam', () => {
        const values: GoalFormInput = formValuesOf(
            goal({ holdings: [goalHolding(), goalHolding({ holdingId: STOCK, ignored: true })] }),
            'pt-BR'
        );
        expect(values).toMatchObject({
            name: 'Reserva de emergência',
            targetMinor: 3120000,
            month: '6',
            year: '2027',
            manualMinor: null,
            holder: 'all',
            reserveMonths: 6,
            autoSource: false
        });
        expect(Object.keys(values.shares)).toEqual([`fixed_income:${SELIC}`]);
        expect(formValuesOf(goal({ targetDate: null }), 'pt-BR')).toMatchObject({ month: '', year: '' });
        expect(formValuesOf(behindTravel(), 'pt-BR').manualMinor).toBe(100000);
    });
});

describe('corpo do envio', () => {
    it('na reserva, manda a escolha da Vera, sem prazo quando não há, e os meses', () => {
        const reserve: GoalFormInput = { ...emptyFormValues('emergency_reserve', ' Reserva '), targetMinor: 100 };
        expect(createBody(reserve, ALONE, 'pt-BR', DAILY_SOURCE)).toEqual({
            kind: 'emergency_reserve',
            name: 'Reserva',
            targetMinor: 100,
            targetDate: null,
            manualMinor: 0,
            reserveMonths: 6,
            holdings: DAILY_SOURCE.auto
        });
    });

    it('na reserva ajustada, só manda os ativos de liquidez diária', () => {
        const reserve: GoalFormInput = {
            ...emptyFormValues('emergency_reserve', 'Reserva'),
            targetMinor: 100,
            autoSource: false,
            shares: { [`fixed_income:${SELIC}`]: '40', [`position:${STOCK}`]: '10' }
        };
        expect(createBody(reserve, ALONE, 'pt-BR', DAILY_SOURCE).holdings).toEqual([
            { kind: 'fixed_income', holdingId: SELIC, shareBps: 4000 }
        ]);
    });

    it('nos outros, usa o último dia do mês, o tipo escolhido ou outro, e o titular só com mais de uma pessoa', () => {
        const car: GoalFormInput = {
            ...emptyFormValues('car', 'Carro'),
            targetMinor: 100,
            month: '2',
            year: '2028',
            holder: '00000000-0000-4000-8000-000000000002',
            shares: { [`position:${STOCK}`]: '10' }
        };
        expect(createBody(car, PAIR, 'pt-BR', DAILY_SOURCE)).toMatchObject({
            kind: 'car',
            targetDate: '2028-02-29',
            holderUserId: '00000000-0000-4000-8000-000000000002',
            holdings: [{ kind: 'position', holdingId: STOCK, shareBps: 1000 }]
        });
        expect(createBody(car, PAIR, 'pt-BR', NO_SOURCE)).not.toHaveProperty('reserveMonths');
        expect(createBody({ ...car, kind: null }, ALONE, 'pt-BR', NO_SOURCE).kind).toBe('other');
    });

    it('na edição, não manda nada quando nada mudou, nem tira os ativos que não contam', () => {
        const current: GoalView = goal({ holdings: [goalHolding(), goalHolding({ holdingId: STOCK, ignored: true })] });
        expect(updateBody(current, formValuesOf(current, 'pt-BR'), PAIR, 'pt-BR', DAILY_SOURCE)).toEqual({});
    });

    it('na edição, manda só o que mudou, e tira o prazo da reserva com null', () => {
        const current: GoalView = goal({
            reserve: { months: 6, baseMinor: 520000, averageMinor: null, suggestedMinor: null, deltaBps: null, shouldUpdate: false }
        });
        const values: GoalFormInput = {
            ...formValuesOf(current, 'pt-BR'),
            name: ' Outro nome ',
            targetMinor: 1,
            month: '',
            year: '',
            holder: '00000000-0000-4000-8000-000000000002',
            reserveMonths: 12
        };
        expect(updateBody(current, values, PAIR, 'pt-BR', DAILY_SOURCE)).toEqual({
            name: 'Outro nome',
            targetMinor: 1,
            targetDate: null,
            holderUserId: '00000000-0000-4000-8000-000000000002',
            reserveMonths: 12
        });
        expect(updateBody(current, values, ALONE, 'pt-BR', DAILY_SOURCE)).not.toHaveProperty('holderUserId');
    });

    it('numa reserva antiga sem base, manda os meses quando o valor muda', () => {
        const current: GoalView = goal();
        const values: GoalFormInput = { ...formValuesOf(current, 'pt-BR'), targetMinor: 5 };
        expect(updateBody(current, values, ALONE, 'pt-BR', DAILY_SOURCE)).toEqual({ targetMinor: 5, reserveMonths: 6 });
        expect(updateBody(behindTravel(), formValuesOf(behindTravel(), 'pt-BR'), ALONE, 'pt-BR', NO_SOURCE)).not.toHaveProperty(
            'reserveMonths'
        );
    });
});
