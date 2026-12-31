import type { ConversationCard, ConversationChip } from '@/features/onboarding/types';
import { chip } from './onboarding';
import { card } from './onboarding-portfolio';

export const PLUGGY_GUIDE: Readonly<Record<string, unknown>> = {
    key: 'pluggy',
    title: 'Ligar a sincronização automática',
    where: 'Para configurar o serviço de Open Finance que a Vera usa (Pluggy), você vai acessar dois sites. Leva uns 10 minutos na primeira vez.',
    checked: true,
    reviewedOn: '2026-12-15',
    steps: [
        'Em "Conectar bancos", crie sua conta, toque em "Conectar Minha Conta" e autorize cada banco no aplicativo dele.',
        'Cadastre-se como desenvolvedor no "Painel", ligue "MeuPluggy" em "Personalização" › "Conectores" e, em "Aplicações", crie uma aplicação e copie o "Client ID" e o "Client Secret".',
        'Cole as duas chaves aqui, juntas ou separadas, em qualquer ordem, para a Vera testar.',
        'Na janela que a Vera abrir, entre com o e-mail do passo 1 para trazer seus bancos automaticamente.'
    ],
    links: [
        { label: 'Conectar bancos', url: 'https://meu.pluggy.ai' },
        { label: 'Painel', url: 'https://dashboard.pluggy.ai' },
        { label: 'Personalização', url: 'https://dashboard.pluggy.ai/customization' },
        { label: 'Aplicações', url: 'https://dashboard.pluggy.ai/applications' }
    ],
    notes: [
        'Copie o Client Secret assim que criar a aplicação. Ele só aparece uma vez.',
        'O uso pessoal é grátis para até 5 bancos. O aviso de teste de 15 dias do painel não limita esse uso.'
    ]
};

export const NUBANK_GUIDE: Readonly<Record<string, unknown>> = {
    key: 'nubank',
    title: 'Extrato do Nubank',
    where: 'No app do Nubank.',
    checked: false,
    steps: ['Abra a conta e toque em "Extrato".', 'Escolha o período e exporte em OFX.'],
    links: [],
    notes: [],
    reviewedOn: '2026-11-28'
};

export function credentialsCard(retry: boolean = false): ConversationCard {
    const base: Readonly<Record<string, unknown>> = {
        provider: 'pluggy',
        guide: PLUGGY_GUIDE,
        submit: 'PUT /spending/connections/credentials'
    };
    return card('credentials', retry ? { ...base, retry: true } : base);
}

export function pluggyConnectCard(): ConversationCard {
    return card('pluggyConnect', {
        connector: 'MeuPluggy',
        token: 'POST /spending/connections/connect-token',
        result: 'POST /spending/connections/connect-result'
    });
}

export function statementUploadCard(): ConversationCard {
    return card('upload', { guide: NUBANK_GUIDE, accept: '', expect: 'o extrato (OFX ou CSV é o melhor)' });
}

export function statementReviewCard(): ConversationCard {
    return card('review', {
        module: 'spending',
        previewId: 'statement-preview-1',
        expiresAt: '2026-11-28T12:30:00.000Z',
        transactions: 38,
        periodStart: '2026-10-01',
        periodEnd: '2026-10-31',
        currency: 'BRL',
        outflowMinor: 482_350,
        inflowMinor: 650_000,
        pagesNotRead: 1,
        sample: [
            { date: '2026-10-03', description: 'Mercado Pão de Açúcar', amountMinor: -18_990 },
            { date: '2026-10-05', description: 'Salário', amountMinor: 650_000 }
        ]
    });
}

export const SPEND_PATH_CHIPS: readonly ConversationChip[] = [
    chip('spendPath.pluggy', 'Sincronização automática', { type: 'SPEND_PATH', path: 'pluggy' }),
    chip('spendPath.statement', 'Mandar o extrato', { type: 'SPEND_PATH', path: 'statement' }),
    chip('spendPath.later', 'Depois', { type: 'SPEND_PATH', path: 'later' }, true)
];

export const PREFER_STATEMENT_CHIP: ConversationChip = chip(
    'spendPath.statement',
    'Prefiro mandar o extrato',
    { type: 'SPEND_PATH', path: 'statement' },
    true
);

export const WIDGET_STATEMENT_CHIP: ConversationChip = chip(
    'spendPath.statement',
    'Mandar o extrato',
    { type: 'SPEND_PATH', path: 'statement' },
    true
);

export const BANK_CHIPS: readonly ConversationChip[] = [
    chip('banks.nubank', 'Nubank', { type: 'PICK_BANK', bank: 'nubank' }),
    chip('banks.itau', 'Itaú', { type: 'PICK_BANK', bank: 'itau' }),
    chip('banks.otherbank', 'Outro banco', { type: 'PICK_BANK', bank: 'otherbank' }, true)
];

export const GOAL_CHIPS: readonly ConversationChip[] = [
    chip('goal.1000', '10% da renda', { type: 'GOAL', goalBps: 1000 }),
    chip('goal.2000', '20% da renda', { type: 'GOAL', goalBps: 2000 }),
    chip('goal.3000', '30% da renda', { type: 'GOAL', goalBps: 3000 }),
    chip('goal.none', 'Sem meta por enquanto', { type: 'GOAL', goalBps: null }, true)
];

export const STATEMENT_REVIEW_CHIPS: readonly ConversationChip[] = [
    chip('statement.confirm', 'Salvar nos gastos', { type: 'CONFIRM_STATEMENT' }),
    chip('statement.fix', 'Tem algo errado', { type: 'FIX_IMPORT' }, true)
];

export function uncategorizedChips(count: number): readonly ConversationChip[] {
    return [
        chip('uncategorized.now', `Revisar as ${String(count)} agora`, { type: 'REVIEW_UNCATEGORIZED', now: true }),
        chip('uncategorized.later', 'Revisar depois', { type: 'REVIEW_UNCATEGORIZED', now: false }, true)
    ];
}
