import { describe, expect, it } from 'vitest';
import { bankReturnSearchSchema } from './bank-return-search.schema';

describe('bankReturnSearchSchema', () => {
    it('aceita connection, status, error e flags de cancelamento', () => {
        expect(bankReturnSearchSchema.parse({ connection: ' conn-1 ', status: 'success' })).toEqual({
            connection: 'conn-1',
            status: 'success'
        });
        expect(bankReturnSearchSchema.parse({ cancelled: 'true', error: 'access_denied' })).toEqual({
            cancelled: true,
            error: 'access_denied'
        });
    });

    it('degrada valores inválidos e ignora parâmetros inventados', () => {
        expect(
            bankReturnSearchSchema.parse({
                connection: '   ',
                cancelled: 'talvez',
                foo: 'bar',
                extra: 123
            })
        ).toEqual({});
    });
});
