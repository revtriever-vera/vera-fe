import { describe, expect, it } from 'vitest';
import { exampleKeys } from './example-keys';

describe('exampleKeys', () => {
    it('sem o áudio mantém a lista de hoje, com reunião e lembrete', () => {
        expect(exampleKeys({ audioEnabled: false, calendarConnected: false })).toEqual([
            'delivery',
            'portfolio',
            'meeting',
            'meetings',
            'reminder'
        ]);
        expect(exampleKeys({ audioEnabled: false, calendarConnected: true })).toEqual([
            'delivery',
            'portfolio',
            'meeting',
            'meetings',
            'reminder'
        ]);
    });

    it('com o áudio e a agenda conectada abre com o gasto e a reunião', () => {
        expect(exampleKeys({ audioEnabled: true, calendarConnected: true })).toEqual(['expense', 'meeting', 'delivery', 'portfolio']);
    });

    it('com o áudio e sem a agenda troca a reunião pelo lembrete', () => {
        expect(exampleKeys({ audioEnabled: true, calendarConnected: false })).toEqual(['expense', 'reminder', 'delivery', 'portfolio']);
    });
});
