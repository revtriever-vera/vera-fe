import { describe, expect, it } from 'vitest';
import { NUBANK_LOGO_URL, accountView } from '../../../../../test/fixtures/spending';
import type { AccountView } from '../../types';
import {
    accountsAsCandidates,
    accountsByIdMap,
    officialLogoUrl,
    parseAccountCandidates,
    withOfficialLogos,
    type AccountCandidate
} from './account-candidates';

describe('accountCandidates', () => {
    it('extrai candidatos válidos de meta.candidates e ignora itens inválidos', () => {
        const candidates: readonly AccountCandidate[] = parseAccountCandidates({
            candidates: [
                {
                    id: 'acc-1',
                    name: 'Nubank Cartão',
                    kind: 'credit_card',
                    institutionName: 'Nubank',
                    numberLast4: '4321',
                    currency: 'BRL'
                },
                { id: 123, name: 'Invalido' },
                null
            ]
        });

        expect(candidates).toEqual([
            {
                id: 'acc-1',
                name: 'Nubank Cartão',
                kind: 'credit_card',
                institutionName: 'Nubank',
                numberLast4: '4321',
                currency: 'BRL',
                institutionLogoUrl: null
            }
        ]);
        expect(parseAccountCandidates(undefined)).toEqual([]);
    });

    it('enriquece apenas com logo oficial servida pela API e descarta URLs inválidas', () => {
        const fileLogo: string = '/spending/institution-logos/nu-financeira';
        const accounts: readonly AccountView[] = [
            accountView({ id: 'acc-1', name: 'Nubank Cartão', institutionLogoUrl: NUBANK_LOGO_URL }),
            accountView({ id: 'acc-2', name: 'Banco X', institutionLogoUrl: 'https://externo.example.test/logo.png' }),
            accountView({ id: 'acc-3', name: 'Nubank Conta', institutionLogoUrl: fileLogo })
        ];
        const map: ReadonlyMap<string, AccountView> = accountsByIdMap(accounts);
        const enriched: readonly AccountCandidate[] = withOfficialLogos(accountsAsCandidates(accounts), map);

        expect(enriched[0]?.institutionLogoUrl).toBe(NUBANK_LOGO_URL);
        expect(enriched[1]?.institutionLogoUrl).toBeNull();
        expect(enriched[2]?.institutionLogoUrl).toBe(fileLogo);
        expect(officialLogoUrl(fileLogo)).toBe(fileLogo);
        expect(officialLogoUrl(null)).toBeNull();
    });
});
