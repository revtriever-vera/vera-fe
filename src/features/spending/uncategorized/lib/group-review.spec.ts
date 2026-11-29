import { describe, expect, it } from 'vitest';
import { ApiError } from '@/shared/lib/api/api-error';
import { categorizeGroupResult, uncategorizedGroup } from '../../../../../test/fixtures/spending';
import { groupId, isMissingRoute, isNewRule, pendingGroups } from './group-review';

function problem(status: number): ApiError {
    return new ApiError({ type: 'about:blank', title: 'Error', status, detail: 'x', requestId: null });
}

describe('group-review', () => {
    it('separa grupos de mesma chave por escopo, sentido e moeda', () => {
        const brl: string = groupId(uncategorizedGroup({ key: 'UBER TRIP' }));
        const usd: string = groupId(uncategorizedGroup({ key: 'UBER TRIP', currency: 'USD' }));

        expect(brl).not.toBe(usd);
    });

    it('tira os grupos pulados da fila', () => {
        const uber: ReturnType<typeof uncategorizedGroup> = uncategorizedGroup({ key: 'UBER TRIP' });
        const ifood: ReturnType<typeof uncategorizedGroup> = uncategorizedGroup({ key: 'IFOOD' });

        expect(pendingGroups([uber, ifood], new Set([groupId(uber)]))).toEqual([ifood]);
    });

    it('reconhece a API sem a rota de grupos pelo 404', () => {
        expect(isMissingRoute(problem(404))).toBe(true);
        expect(isMissingRoute(problem(500))).toBe(false);
        expect(isMissingRoute(new Error('rede'))).toBe(false);
        expect(isMissingRoute(null)).toBe(false);
    });

    it('só a regra criada agora pode ser desfeita', () => {
        expect(isNewRule(categorizeGroupResult())).toBe(true);
        expect(isNewRule(categorizeGroupResult({ updatedAt: '2026-11-28T12:00:00.000Z' }))).toBe(false);
    });
});
