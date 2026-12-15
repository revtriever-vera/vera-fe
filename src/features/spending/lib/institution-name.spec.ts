import { describe, expect, it } from 'vitest';
import { accountView } from '../../../../test/fixtures/spending';
import { accountInstitutionName } from './institution-name';

describe('instituição usada na logo da conta', () => {
    it.each(['MeuPluggy', 'Pluggy', ' MEU pluggy '])('oculta %s apenas se for o conector da sincronização', (institutionName) => {
        expect(accountInstitutionName(accountView({ institutionName, source: 'pluggy' }))).toBeNull();
        expect(accountInstitutionName(accountView({ institutionName, source: 'file' }))).toBe(institutionName);
    });

    it('mantém o nome do banco', () => {
        expect(accountInstitutionName(accountView({ institutionName: 'Banco Exemplo', source: 'pluggy' }))).toBe('Banco Exemplo');
    });
});
