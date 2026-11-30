import type {
    LearnFeedDocument,
    LearnFeedItem,
    LearnFeedResponse,
    LearnFeedReview,
    LearnFeedStudy,
    StudyMaterial,
    StudyMaterialsResponse
} from '@/features/study/types';

export function studyMaterial(overrides: Partial<StudyMaterial> = {}): StudyMaterial {
    return {
        id: 'b3-fgc',
        source: 'b3',
        url: 'https://borainvestir.b3.com.br/fgc',
        imageUrl: null,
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

export function feedStudy(overrides: Partial<LearnFeedStudy> = {}): LearnFeedStudy {
    return { ...studyMaterial(), type: 'study', suggestion: null, ...overrides };
}

export function feedSuggestion(overrides: Partial<LearnFeedStudy> = {}): LearnFeedStudy {
    return feedStudy({
        id: 'cvm-fii',
        source: 'cvm',
        url: 'https://www.gov.br/investidor/fii',
        title: 'Fundos imobiliários',
        summary: 'Como funcionam os FIIs e o que olhar antes de comprar.',
        theme: 'fiis',
        triggers: ['class_concentration'],
        classKeys: ['fii'],
        suggestion: { trigger: 'class_concentration', classKey: 'fii', reason: 'Seus FIIs são 42% do patrimônio.' },
        ...overrides
    });
}

export function feedDocument(overrides: Partial<LearnFeedDocument> = {}): LearnFeedDocument {
    return {
        type: 'document',
        id: '0b7c2f5e-5d0a-4a43-9a51-2f5c1f8f0a01',
        date: '2026-11-27T13:00:00.000Z',
        assetId: '6b0f1c1e-1f7a-4a3f-8a3c-6c2d1c9e7b10',
        symbol: 'PETR4',
        assetName: 'Petrobras PN',
        logoUrl: 'https://icons.example.com/petr4.png',
        kind: 'relevant_fact',
        category: 'relevant_fact',
        title: 'Comunicação sobre aquisição de ativos',
        summary: 'A companhia comprou duas refinarias e vai pagar em três parcelas.',
        summaryAvailable: true,
        weightLine: 'PETR4 é 8% da sua carteira.',
        documentUrl: 'https://www.rad.cvm.gov.br/doc/1',
        source: 'cvm_ipe',
        ...overrides
    };
}

export function feedReview(overrides: Partial<LearnFeedReview> = {}): LearnFeedReview {
    return {
        type: 'review',
        id: '9d1c4e7a-2b3f-4c5d-8e9f-0a1b2c3d4e5f',
        month: '2026-11',
        date: '2026-12-01T09:00:00.000Z',
        baseCurrency: 'BRL',
        returnPct: 1.23,
        topMover: { symbol: 'PETR4', variationPct: -4.5 },
        incomeMinor: 12345,
        sustainCoveragePct: null,
        ...overrides
    };
}

export function learnFeedPage(items: readonly LearnFeedItem[] = [], nextCursor: string | null = null): LearnFeedResponse {
    return { notice: 'Isto não é uma recomendação de compra ou venda.', items: [...items], nextCursor };
}
