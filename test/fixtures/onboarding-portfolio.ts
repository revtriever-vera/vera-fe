import type { ConversationCard, ConversationCardType, ConversationChip, EvolutionPreviewCard } from '@/features/onboarding/types';
import { chip } from './onboarding';

export function card(
    type: Exclude<ConversationCardType, EvolutionPreviewCard['type'] | 'bankConnect'>,
    fields: Readonly<Record<string, unknown>> = {}
): ConversationCard {
    return { ...fields, type };
}

export function evolutionPreviewCard(overrides: Partial<EvolutionPreviewCard> = {}): EvolutionPreviewCard {
    return {
        type: 'evolutionPreview',
        firstMonth: '2019-11',
        operationCount: 214,
        contributionMinor: 8_240_000,
        currency: 'BRL',
        status: 'building',
        href: '/portfolio/evolution',
        ...overrides
    };
}

export const SOURCE_OPTIONS: readonly Readonly<Record<string, string>>[] = [
    { id: 'b3', label: 'Corretora no Brasil', hint: 'ações, FIIs, ETFs e Tesouro Direto, tudo pela B3' },
    { id: 'ext', label: 'Corretora no exterior', hint: 'Avenue, Inter Global, Nomad e afins' },
    { id: 'crypto', label: 'Cripto', hint: 'Binance, Mercado Bitcoin, Coinbase' },
    { id: 'bank', label: 'Renda fixa no banco', hint: 'CDB, LCI ou LCA direto no banco' }
];

const B3_LINK: Readonly<Record<string, string>> = { label: 'Área do Investidor da B3', url: 'https://www.investidor.b3.com.br/login' };

export const GUIDES: Readonly<Record<string, Readonly<Record<string, unknown>>>> = {
    b3neg: {
        key: 'b3neg',
        title: 'Negociação da B3 (compras e vendas)',
        where: 'No computador, pelo site da B3. O app da B3 ainda não baixa o Excel.',
        steps: [
            'Entre em investidor.b3.com.br com CPF e senha.',
            'No menu da esquerda, abra "Extratos" e escolha a aba "Negociação".',
            'Toque em "Baixar" e escolha "Arquivo em Excel".'
        ],
        links: [B3_LINK],
        notes: ['Os dados da B3 começam em novembro de 2019.'],
        checked: true,
        reviewedOn: '2026-11-28'
    },
    b3mov: {
        key: 'b3mov',
        title: 'Movimentação da B3 (proventos, desdobramentos, transferências)',
        where: 'No mesmo site, logo depois da Negociação.',
        steps: ['Em "Extratos", escolha a aba "Movimentação".', 'Toque em "Baixar" e escolha "Arquivo em Excel".'],
        links: [B3_LINK],
        notes: [],
        checked: true,
        reviewedOn: '2026-11-28'
    },
    inter: {
        key: 'inter',
        title: 'Extrato mensal do Inter (investimentos nos EUA)',
        where: 'No app do Inter.',
        steps: ['Abra "Investir" e depois "Investimentos EUA".'],
        links: [
            { label: 'Ajuda do Inter', url: 'https://ajuda.inter.co/investimentos/como-ficam-registrados-os-investimentos-no-exterior' }
        ],
        notes: [],
        checked: false,
        reviewedOn: '2026-11-28'
    },
    selfcustody: {
        key: 'selfcustody',
        title: 'Saldos da sua carteira de cripto',
        where: 'No app ou na extensão da carteira (Ledger Live, MetaMask, Trust Wallet e afins).',
        steps: ['Abra a carteira e vá na tela que lista os saldos de cada moeda.'],
        links: [],
        notes: ['Nunca mande a frase de recuperação (seed) nem a chave privada. Eu nunca vou pedir.'],
        checked: true,
        reviewedOn: '2026-11-28'
    }
};

export function uploadCard(guide: string | null, expect: string, accept: string = ''): ConversationCard {
    return card('upload', { guide: guide === null ? null : GUIDES[guide], accept, expect });
}

export interface ReviewRow {
    readonly ticker: string;
    readonly name: string;
    readonly quantity: string | null;
}

export const B3_ROWS: readonly ReviewRow[] = [
    { ticker: 'PETR4', name: 'Petrobras PN', quantity: '300' },
    { ticker: 'HGLG11', name: 'CSHG Logística', quantity: '40' }
];

export const WALLET_ROWS: readonly ReviewRow[] = [
    { ticker: 'BTC', name: 'Bitcoin', quantity: '0.04213' },
    { ticker: 'ETH', name: 'Ethereum', quantity: '1.5' }
];

export function reviewCard(rows: readonly ReviewRow[], missingCost: boolean = false): ConversationCard {
    return card('review', {
        previewId: 'preview-1',
        expiresAt: '2026-11-28T12:30:00.000Z',
        source: 'b3',
        documentType: null,
        operations: rows.length * 3,
        assets: rows.length,
        blocked: 0,
        duplicates: 0,
        addsToPosition: 0,
        missingCost,
        positions: rows.map((row: ReviewRow) => ({ ...row, averagePrice: null }))
    });
}

export const NO_FILE_CHIP: ConversationChip = chip('files.none', 'Não tenho agora', { type: 'NO_FILE' }, true);

export const REVIEW_CHIPS: readonly ConversationChip[] = [
    chip('review.confirm', 'Adicionar à carteira', { type: 'CONFIRM_IMPORT' }),
    chip('review.fix', 'Tem algo errado', { type: 'FIX_IMPORT' }, true)
];

export const CONSENT_CHIPS: readonly ConversationChip[] = [
    chip('consent.allow', 'Permitir este envio', { type: 'CONSENT', allow: true }),
    chip('consent.deny', 'Não enviar', { type: 'CONSENT', allow: false }, true)
];

export const TARGET_CHIPS: readonly ConversationChip[] = [
    chip('target.now', 'Definir agora', { type: 'TARGET', choice: 'now' }),
    chip('target.later', 'Depois', { type: 'TARGET', choice: 'later' }, true)
];

export const EXCHANGE_CHIPS: readonly ConversationChip[] = [
    chip('exchanges.binance', 'Binance', { type: 'PICK_EXCHANGE', exchange: 'binance' }),
    chip('exchanges.selfcustody', 'Carteira própria', { type: 'PICK_EXCHANGE', exchange: 'selfcustody' }),
    chip('exchanges.other', 'Outra', { type: 'PICK_EXCHANGE', exchange: 'other' }, true)
];
