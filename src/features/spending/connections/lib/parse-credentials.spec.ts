import { describe, expect, it } from 'vitest';
import { parseCredentials } from './parse-credentials';

const ID: string = '3f9a1c2e-5b7d-4e8f-9a0b-1c2d3e4f5a6b';

describe('parseCredentials', () => {
    it.each([
        'Client ID: x / Client Secret: y',
        'Client Secret: y\nClient ID: x',
        'clientSecret=y;clientId=x',
        'Client ID\nx\nClient Secret\ny'
    ])('separa as chaves com rótulos em qualquer ordem', (text: string) => {
        expect(parseCredentials(text)).toEqual({ clientId: 'x', clientSecret: 'y' });
    });
    it.each([', ', '; '])('remove o separador %s sem alterar a barra no fim do segredo', (separator: string) => {
        const id: string = 'Client ID: ' + ID;
        const secret: string = 'Client Secret: synthetic-secret/';
        const expected: { clientId: string; clientSecret: string } = { clientId: ID, clientSecret: 'synthetic-secret/' };
        expect(parseCredentials(id + separator + secret)).toEqual(expected);
        expect(parseCredentials(secret + separator + id)).toEqual(expected);
    });
    it.each([ID + ' secret/+=', 'secret/+=\n' + ID])('reconhece o UUID sem rótulo e preserva o segredo', (text: string) => {
        expect(parseCredentials(text)).toEqual({ clientId: ID, clientSecret: 'secret/+=' });
    });
    it('aceita uma chave por vez e deixa texto simples para o campo ativo', () => {
        expect(parseCredentials('Client Secret: a/A+/\nClient ID: x')).toEqual({ clientId: 'x', clientSecret: 'a/A+/' });
        expect(parseCredentials('Client Secret: a/A+')).toEqual({ clientSecret: 'a/A+' });
        expect(parseCredentials('Client ID: x')).toEqual({ clientId: 'x' });
        expect(parseCredentials(ID)).toBeNull();
        expect(parseCredentials('Client ID: x / Client ID: z')).toBeNull();
    });
});
