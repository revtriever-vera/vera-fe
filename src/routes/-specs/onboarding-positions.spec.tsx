import { afterEach, it, expect, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { ConversationAction, OnboardingConversation, PreviewRow } from '@/features/onboarding/types';
import { server } from '../../../test/msw/server';
import { conversation, message } from '../../../test/fixtures/onboarding';
import { card, SOURCE_OPTIONS, TARGET_CHIPS } from '../../../test/fixtures/onboarding-portfolio';
import { emptyOverview, portfolioSettings } from '../../../test/fixtures/portfolio';
import { netWorthOverview } from '../../../test/fixtures/net-worth';
import { problem } from '../../../test/fixtures/auth';
import { statementFile, stubNodeMultipart } from '../../../test/helpers/node-multipart';
import { renderRouterAt } from '../../../test/router';

const PREVIEW: string = '*/onboarding/conversation/positions/preview';
const TEXT: string = '20 mil em CDB no Nubank, 5 mil em PETR4 e 10 mil no Tesouro IPCA';
const CDB: PreviewRow = { status: 'ready', product: 'CDB', institution: 'Nubank', amountCents: 2000000, currency: 'BRL', classKey: null };
const ROWS: PreviewRow[] = [
    CDB,
    { ...CDB, product: 'PETR4', institution: null, amountCents: 500000, classKey: 'acoes_br' },
    { ...CDB, product: 'Tesouro IPCA', institution: null, amountCents: 1000000, classKey: 'rf_ipca' }
];

afterEach(() => {
    vi.unstubAllGlobals();
});
function sources(positionInput: string): OnboardingConversation {
    return conversation({
        step: 'sources',
        modules: { portfolio: true, spending: false },
        messages: [message('vera', 'Onde?', { open: true, card: card('sources', { positionInput, options: SOURCE_OPTIONS }) })]
    });
}
function target(): OnboardingConversation {
    return conversation({
        step: 'target',
        pending: [{ key: 'portfolio.positionDetails', label: 'Detalhes' }],
        modules: { portfolio: true, spending: false },
        messages: [message('vera', 'Meta?', { open: true, chips: [...TARGET_CHIPS] })]
    });
}
function open(start: OnboardingConversation): ConversationAction[] {
    const actions: ConversationAction[] = [];
    server.use(
        http.get('*/onboarding/conversation', () => HttpResponse.json(start)),
        http.post('*/onboarding/conversation/actions', async ({ request }) => {
            const action: ConversationAction = (await request.json()) as ConversationAction;
            actions.push(action);
            if (action.type === 'CHOOSE_MODULES') return HttpResponse.json(sources('consent'));
            if (action.type === 'AI_CONSENT') return HttpResponse.json(sources(action.allow ? 'ready' : 'unavailable'));
            return HttpResponse.json(target());
        }),
        http.get('*/portfolio/overview', () =>
            HttpResponse.json(
                emptyOverview({
                    empty: false,
                    totalMinor: 3500000,
                    unclassifiedMinor: 2000000,
                    classes: emptyOverview().classes.map((row) => ({ ...row, shareBps: row.systemKey === 'acoes_br' ? 1429 : 0 }))
                })
            )
        ),
        http.get('*/allocation/settings', () => HttpResponse.json(portfolioSettings({ targetsDefined: false }))),
        http.get('*/net-worth', () => HttpResponse.json(netWorthOverview({ netMinor: 3500000 })))
    );
    renderRouterAt('/onboarding', { signedIn: true });
    return actions;
}
async function press(user: UserEvent, name: string): Promise<void> {
    await user.click(await screen.findByRole('button', { name }));
}
const SEND: string = 'Enviar para a IA e conferir';
const CONFIRM: string = 'Confirmar saldos';
it('mostra o patrimônio e a meta em cinco toques, com uma mensagem e uma confirmação', async () => {
    const user: UserEvent = userEvent.setup();
    const actions: ConversationAction[] = open(conversation());
    const sent: unknown[] = [];
    server.use(
        http.post(PREVIEW, async ({ request }) => {
            sent.push(await request.json());
            return HttpResponse.json({ positions: ROWS });
        })
    );
    await press(user, 'Meus investimentos');
    await press(user, 'Permitir IA');
    await user.type(await screen.findByRole('textbox', { name: /Quanto você tem/ }), TEXT);
    await press(user, SEND);
    await screen.findByText('PETR4');
    expect(screen.getByText('Nubank')).toBeVisible();
    expect(screen.getByText('Tesouro IPCA')).toBeVisible();
    expect(sent).toEqual([{ text: TEXT, modelConsent: true }]);
    expect(actions).toHaveLength(2);
    await press(user, CONFIRM);
    expect(await screen.findByText(/35.000,00/)).toBeVisible();
    expect(screen.getByText('Carteira e meta sugerida (moderada)')).toBeVisible();
    expect(screen.getByText(/20.000,00/)).toBeVisible();
    expect(actions).toHaveLength(3);
    expect(screen.getByText('14,29%')).toBeVisible();
    expect(actions[2]).toEqual({
        type: 'CONFIRM_POSITIONS',
        positions: ROWS.map(({ product, institution, status, currency, amountCents }) => ({
            product,
            institution,
            status,
            currency,
            amountCents
        }))
    });
});
it('não envia o print até a permissão e exige corrigir uma linha desconhecida', async () => {
    await stubNodeMultipart();
    const user: UserEvent = userEvent.setup();
    const actions: ConversationAction[] = open(sources('ready'));
    const sent: unknown[] = [];
    server.use(
        http.post(PREVIEW + '/file', async ({ request }) => {
            const data: FormData = await request.formData();
            sent.push(data.get('modelConsent'), data.has('file'));
            return HttpResponse.json({ positions: [{ ...CDB, status: 'unrecognized', product: null, amountCents: null }] });
        })
    );
    fireEvent.change(await screen.findByLabelText(/Anexar print/), { target: { files: [statementFile('png', 'print.png', 'image/png')] } });
    expect(sent).toHaveLength(0);
    await press(user, SEND);
    await screen.findByText(/Não entendi/);
    expect(sent).toEqual(['true', true]);
    expect(screen.getByRole('button', { name: CONFIRM })).toBeDisabled();
    await press(user, 'Corrigir investimento 1');
    await press(user, 'Aplicar correção');
    expect(await screen.findByText(/Informe um nome/)).toBeVisible();
    await user.type(screen.getByLabelText('Produto ou código'), 'CDB');
    await user.type(screen.getByLabelText('Saldo atual'), '520,45');
    await press(user, 'Aplicar correção');
    await screen.findByText(/520,45/);
    expect(actions).toHaveLength(0);
    await press(user, CONFIRM);
    await screen.findByText(/35.000,00/);
    expect(actions[0]?.positions).toEqual([
        { status: 'ready', product: 'CDB', institution: 'Nubank', currency: 'BRL', amountCents: 52045 }
    ]);
});
it('mantém o formulário sem consentimento', async () => {
    const user: UserEvent = userEvent.setup();
    const actions: ConversationAction[] = open(sources('consent'));
    await press(user, 'Usar formulário');
    expect(await screen.findByRole('checkbox', { name: /Renda fixa no banco/ })).toBeEnabled();
    expect(actions).toEqual([{ type: 'AI_CONSENT', allow: false }]);
});
it('mantém a mensagem após erro e oferece a entrada manual', async () => {
    const user: UserEvent = userEvent.setup();
    open(sources('ready'));
    server.use(http.post(PREVIEW, () => HttpResponse.json(problem('usage.cap_reached', 429), { status: 429 })));
    await user.type(await screen.findByRole('textbox', { name: /Quanto você tem/ }), TEXT);
    await press(user, SEND);
    await screen.findByText(/limite de IA/);
    expect(screen.getByRole('textbox')).toHaveValue(TEXT);
    await press(user, 'Usar formulário');
    expect(await screen.findByRole('checkbox', { name: /Renda fixa no banco/ })).toBeEnabled();
    await press(user, 'Voltar à mensagem');
    expect(screen.getByRole('textbox')).toHaveValue(TEXT);
});
it('não confirma uma linha ambígua até a revisão da moeda e do valor', async () => {
    const user: UserEvent = userEvent.setup();
    open(sources('ready'));
    server.use(http.post(PREVIEW, () => HttpResponse.json({ positions: [{ ...CDB, status: 'ambiguous', currency: null }] })));
    await user.type(await screen.findByRole('textbox', { name: /Quanto você tem/ }), TEXT);
    await press(user, SEND);
    await screen.findByText(/Qual é o produto/);
    expect(screen.getByRole('button', { name: CONFIRM })).toBeDisabled();
    await press(user, 'Corrigir investimento 1');
    await user.selectOptions(screen.getByRole('combobox'), 'USD');
    await press(user, 'Aplicar correção');
    expect(await screen.findByText(/US\$/)).toBeVisible();
    expect(screen.getByRole('button', { name: CONFIRM })).toBeEnabled();
    await press(user, 'Rever envio');
    expect(screen.getByRole('textbox')).toHaveValue(TEXT);
});
