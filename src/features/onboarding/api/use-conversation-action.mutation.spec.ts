import { describe, expect, it } from 'vitest';
import { settingsChangedBy } from './use-conversation-action.mutation';

describe('settingsChangedBy', () => {
    it('permitir a IA renova o consentimento e o que depende dele', () => {
        expect(settingsChangedBy({ type: 'AI_CONSENT', allow: true })).toEqual([['ai']]);
    });

    it('renova os totais de carteira e patrimônio quando confirma os saldos', () => {
        expect(settingsChangedBy({ type: 'CONFIRM_POSITIONS' })).toEqual([['portfolio'], ['net-worth']]);
    });
    it('a meta renova as configurações de Gastos, onde ficam a meta e a renda', () => {
        expect(settingsChangedBy({ type: 'GOAL', goalBps: 2000, incomeMinor: 800_000 })).toEqual([['spending', 'settings']]);
    });

    it('recusar a IA e as outras ações não mexem em configuração', () => {
        expect(settingsChangedBy({ type: 'AI_CONSENT', allow: false })).toEqual([]);
        expect(settingsChangedBy({ type: 'TARGET', choice: 'now' })).toEqual([]);
    });
});
