import type { StudyMaterial, StudyMaterialsResponse } from '@/features/study/types';

export function studyMaterial(overrides: Partial<StudyMaterial> = {}): StudyMaterial {
    return {
        id: 'b3-fgc',
        source: 'b3',
        url: 'https://borainvestir.b3.com.br/fgc',
        format: 'page',
        contentLocale: 'pt-BR',
        theme: 'fgc',
        triggers: ['fgc_over_limit'],
        classKeys: [],
        checkedAt: '2026-11-28',
        title: 'O que o FGC cobre',
        summary: 'Explica o limite de R$ 250 mil por CPF e por conglomerado.',
        ...overrides
    };
}

export function studyCatalog(): readonly StudyMaterial[] {
    return [
        studyMaterial(),
        studyMaterial({
            id: 'b3-vender-antes',
            title: 'Vender antes ou levar ao vencimento',
            theme: 'vencimento',
            triggers: ['maturity_soon']
        }),
        studyMaterial({
            id: 'td-ipca',
            source: 'tesouro_direto',
            url: 'https://www.tesourodireto.com.br/ipca',
            title: 'Tesouro IPCA+',
            theme: 'vencimento',
            triggers: ['maturity_soon'],
            classKeys: ['rf_ipca']
        }),
        studyMaterial({
            id: 'b3-rebalanceamento',
            title: 'Rebalancear a carteira',
            theme: 'carteira_alvo',
            triggers: ['target_deviation']
        }),
        studyMaterial({
            id: 'cvm-etfs',
            source: 'cvm',
            title: 'Diversificar',
            theme: 'diversificacao',
            triggers: ['issuer_concentration']
        }),
        studyMaterial({
            id: 'cvm-acoes',
            source: 'cvm',
            title: 'Ações',
            theme: 'acoes',
            triggers: ['class_concentration'],
            classKeys: ['acoes_br']
        }),
        studyMaterial({
            id: 'bcb-caderno',
            source: 'bcb',
            format: 'pdf',
            title: 'Caderno de Educação Financeira',
            theme: 'orcamento',
            triggers: ['spending_above_average']
        }),
        studyMaterial({ id: 'bcb-sufoco', source: 'bcb', title: 'Sair do sufoco', theme: 'dividas', triggers: ['cut_suggested'] }),
        studyMaterial({ id: 'cvm-objetivos', source: 'cvm', title: 'Objetivos', theme: 'objetivos', triggers: ['goal_behind'] })
    ];
}

export function studyMaterials(items: readonly StudyMaterial[] = []): StudyMaterialsResponse {
    return { items: [...items] };
}
