import { afterEach, describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { sessionIdentity } from '../../../test/fixtures/auth';
import { member, membersList } from '../../../test/fixtures/members';
import { estimatedMortgage, FINANCING_SERIES_ID, financingSeries, mortgage, netWorthItem } from '../../../test/fixtures/net-worth';
import { confirmedLight, recurringOverview, SERIES_ID_LIGHT } from '../../../test/fixtures/recurring';
import { fakeNetWorth, type FakeNetWorth } from '../../../test/helpers/net-worth-server';
import { signedInHandlers } from '../../../test/msw/handlers/auth.handlers';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

type Role = 'owner' | 'editor' | 'viewer';

const MORTGAGE_PATH: string = '/net-worth/items/00000000-0000-4000-8000-0000000000f3';

afterEach(() => {
    window.localStorage.clear();
});

function open(role: Role = 'editor', spending: boolean = true): UserEvent {
    server.use(
        http.get('*/auth/me', (): Response => HttpResponse.json(sessionIdentity({ role, modules: { portfolio: true, spending } }))),
        ...signedInHandlers(),
        http.get('*/members', (): Response => HttpResponse.json(membersList({ members: [member()], invites: [] })))
    );
    renderRouterAt('/net-worth');
    return userEvent.setup();
}

async function openEdit(user: UserEvent, name: string): Promise<HTMLElement> {
    await user.click(await screen.findByRole('button', { name: `Ações de ${name}` }));
    await user.click(screen.getByRole('menuitem', { name: 'Editar' }));
    return screen.getByRole('dialog', { name: `Editar ${name}` });
}

async function pickKind(user: UserEvent, kind: string): Promise<void> {
    await user.click(await screen.findByRole('button', { name: 'Adicionar' }));
    await user.click(within(screen.getByRole('list', { name: 'Tipo' })).getByRole('button', { name: kind }));
}

describe('dívida: parcelas no formulário', () => {
    it('salva o valor da parcela e as parcelas que faltam numa dívida', async () => {
        const fake: FakeNetWorth = fakeNetWorth([]);
        const user: UserEvent = open();
        await user.click(await screen.findByRole('button', { name: 'Adicionar' }));
        await user.click(within(screen.getByRole('list', { name: 'Tipo' })).getByRole('button', { name: 'Financiamento do imóvel' }));
        await user.type(screen.getByLabelText('Valor'), '100000');
        await user.click(screen.getByRole('button', { name: 'Mais opções' }));
        await user.type(screen.getByLabelText('Valor da parcela'), '1850');
        await user.type(screen.getByLabelText('Parcelas que faltam'), '100');
        await user.click(screen.getByRole('button', { name: 'Salvar' }));

        expect(await screen.findByText('Item salvo.')).toBeInTheDocument();
        expect(fake.requests[0]?.body).toEqual({ kind: 'mortgage', valueMinor: 10000000, installmentMinor: 185000, installmentsLeft: 100 });
    });

    it('não mostra os campos de parcela num bem e recusa parcelas fora de 1 a 1200', async () => {
        const fake: FakeNetWorth = fakeNetWorth([]);
        const user: UserEvent = open();
        await pickKind(user, 'Imóvel');
        await user.click(screen.getByRole('button', { name: 'Mais opções' }));
        expect(screen.queryByLabelText('Valor da parcela')).not.toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Trocar o tipo' }));
        await user.click(within(screen.getByRole('list', { name: 'Tipo' })).getByRole('button', { name: 'Empréstimo' }));
        await user.type(screen.getByLabelText('Valor'), '5000');
        await user.click(screen.getByRole('button', { name: 'Mais opções' }));
        await user.type(screen.getByLabelText('Parcelas que faltam'), '0');
        await user.click(screen.getByRole('button', { name: 'Salvar' }));
        expect(await screen.findByText('Use um número de 1 a 1200.')).toBeInTheDocument();
        expect(fake.requests).toEqual([]);
    });
});

describe('dívida: sugestão da conta', () => {
    it('pergunta pela conta achada nos gastos e Sim, ligar grava a ligação', async () => {
        const fake: FakeNetWorth = fakeNetWorth([mortgage({ installmentMinor: 185000, suggestedSeries: [financingSeries()] })]);
        const user: UserEvent = open();
        const question: HTMLElement = await screen.findByText(/Achei nos seus gastos uma conta de/);
        expect(question.textContent?.replace(/\s/g, ' ')).toBe(
            'Achei nos seus gastos uma conta de R$ 1.850,00 todo mês: Financiamento Caixa. É a parcela desta dívida?'
        );
        await user.click(screen.getByRole('button', { name: 'Sim, ligar Financiamento Caixa a Financiamento do imóvel' }));

        expect(await screen.findByText('Conta ligada à dívida.')).toBeInTheDocument();
        expect(fake.requests).toEqual([{ method: 'PATCH', path: MORTGAGE_PATH, body: { recurringSeriesId: FINANCING_SERIES_ID } }]);
        expect(screen.queryByText(/Achei nos seus gastos/)).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Ações de Financiamento do imóvel' })).toHaveFocus();
    });

    it('Não some com a pergunta e ela não volta para aquela conta', async () => {
        fakeNetWorth([mortgage({ installmentMinor: 185000, suggestedSeries: [financingSeries()] })]);
        const user: UserEvent = open();
        await user.click(
            await screen.findByRole('button', { name: 'Não, Financiamento Caixa não é a parcela de Financiamento do imóvel' })
        );
        expect(screen.queryByText(/Achei nos seus gastos/)).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Ações de Financiamento do imóvel' })).toHaveFocus();
        expect(window.localStorage.getItem('vera.netWorth.dismissedSeries')).toContain(FINANCING_SERIES_ID);
    });

    it('diz por que a conta não pode ser ligada quando a API recusa', async () => {
        fakeNetWorth([mortgage({ installmentMinor: 185000, suggestedSeries: [financingSeries()] })]);
        server.use(
            http.patch('*/net-worth/items/:id', (): Response =>
                HttpResponse.json(
                    {
                        type: 'net_worth.series_not_linkable',
                        title: 'x',
                        status: 422,
                        detail: 'x',
                        requestId: 'r1',
                        meta: { seriesId: FINANCING_SERIES_ID, reason: 'already_linked' }
                    },
                    { status: 422 }
                )
            )
        );
        const user: UserEvent = open();
        await user.click(await screen.findByRole('button', { name: /^Sim, ligar/ }));
        expect(await screen.findByText('Essa conta já paga outra dívida. Escolha outra.')).toBeInTheDocument();
    });

    it('com Gastos desligado, não há pergunta nem campo de conta', async () => {
        fakeNetWorth([mortgage({ installmentMinor: 185000, suggestedSeries: [financingSeries()] })]);
        const user: UserEvent = open('editor', false);
        const dialog: HTMLElement = await openEdit(user, 'Financiamento do imóvel');
        expect(screen.queryByText(/Achei nos seus gastos/)).not.toBeInTheDocument();
        expect(within(dialog).getByLabelText('Valor da parcela')).toBeInTheDocument();
        expect(within(dialog).queryByText('Conta que paga esta dívida')).not.toBeInTheDocument();
    });
});

describe('dívida: saldo estimado', () => {
    it('mostra estimado, as parcelas pagas e as que faltam, e o topo usa o estimado', async () => {
        fakeNetWorth([estimatedMortgage()], 0);
        open();
        const owe: HTMLElement = await screen.findByRole('region', { name: 'Bens e dívidas' });
        expect(within(owe).getByText('estimado')).toBeInTheDocument();
        expect(within(owe).getByText('3 parcelas pagas desde 10/08 · faltam 97')).toBeInTheDocument();
        expect(within(owe).queryByText(/informado em/)).not.toBeInTheDocument();
        expect(screen.getByRole('region', { name: 'Quanto você tem' })).toHaveTextContent('Com R$ 97.000,00 em dívidas');
    });

    it('Confirmar saldo abre com o estimado e as parcelas e grava como informado', async () => {
        const fake: FakeNetWorth = fakeNetWorth([estimatedMortgage()], 0);
        const user: UserEvent = open();
        await user.click(await screen.findByRole('button', { name: 'Ações de Financiamento do imóvel' }));
        await user.click(screen.getByRole('menuitem', { name: 'Confirmar saldo' }));
        const dialog: HTMLElement = screen.getByRole('dialog', { name: 'Confirmar saldo de Financiamento do imóvel' });
        expect(dialog).toHaveTextContent('Estimado pelas parcelas pagas. Confirme o saldo no app do banco quando puder.');
        expect(within(dialog).getByLabelText('Saldo devedor de hoje')).toHaveValue('97.000,00');
        expect(within(dialog).getByLabelText('Parcelas que faltam')).toHaveValue('97');
        await user.clear(within(dialog).getByLabelText('Saldo devedor de hoje'));
        await user.type(within(dialog).getByLabelText('Saldo devedor de hoje'), '97400');
        await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));

        expect(await screen.findByText('Saldo confirmado.')).toBeInTheDocument();
        expect(fake.requests).toEqual([
            { method: 'POST', path: `${MORTGAGE_PATH}/values`, body: { valueMinor: 9740000, installmentsLeft: 97 } }
        ]);
        expect(await screen.findByText('-R$ 97.400,00')).toBeInTheDocument();
        expect(screen.queryByText('estimado')).not.toBeInTheDocument();
    });

    it('o Leitor vê a estimativa sem Confirmar saldo nem Sim, ligar', async () => {
        fakeNetWorth(
            [estimatedMortgage(), mortgage({ id: '00000000-0000-4000-8000-0000000000f4', suggestedSeries: [financingSeries()] })],
            0
        );
        open('viewer');
        expect(await screen.findByText('3 parcelas pagas desde 10/08 · faltam 97')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Confirmar saldo/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Sim, ligar/ })).not.toBeInTheDocument();
    });
});

describe('dívida: ligar à mão', () => {
    it('com a ligação quebrada, avisa e Escolher outra liga a uma conta da lista', async () => {
        const fake: FakeNetWorth = fakeNetWorth([mortgage({ recurringSeriesId: FINANCING_SERIES_ID, linkBroken: true })]);
        server.use(
            http.get('*/spending/recurring', (): Response => HttpResponse.json(recurringOverview({ confirmed: [confirmedLight()] })))
        );
        const user: UserEvent = open();
        expect(await screen.findByText('A conta ligada não existe mais')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /^Financiamento do imóvel/ }));
        const dialog: HTMLElement = screen.getByRole('dialog', { name: 'Editar Financiamento do imóvel' });
        expect(within(dialog).getByText('Conta que paga esta dívida')).toBeInTheDocument();
        await user.click(await within(dialog).findByRole('combobox'));
        await user.click(await screen.findByRole('option', { name: /Enel/ }));
        await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));

        expect(await screen.findByText('Alterações salvas.')).toBeInTheDocument();
        expect(fake.requests[0]?.body).toEqual({ name: null, recurringSeriesId: SERIES_ID_LIGHT });
        expect(screen.queryByText('A conta ligada não existe mais')).not.toBeInTheDocument();
    });

    it('diz quando não deu para carregar as contas', async () => {
        fakeNetWorth([mortgage()]);
        server.use(
            http.get('*/spending/recurring', (): Response =>
                HttpResponse.json({ type: 'x', title: 'x', status: 400, detail: 'x', requestId: 'r1' }, { status: 400 })
            )
        );
        const user: UserEvent = open();
        const dialog: HTMLElement = await openEdit(user, 'Financiamento do imóvel');
        expect(await within(dialog).findByText('Não deu para carregar as contas de Assinaturas e contas.')).toBeInTheDocument();
        server.use(
            http.get('*/spending/recurring', (): Response => HttpResponse.json(recurringOverview({ confirmed: [confirmedLight()] })))
        );
        await user.click(within(dialog).getByRole('button', { name: 'Tentar de novo' }));
        expect(await within(dialog).findByText('Conta que paga esta dívida')).toBeInTheDocument();
    });

    it('o cartão parcelado não mostra o campo de conta', async () => {
        fakeNetWorth([netWorthItem({ id: '00000000-0000-4000-8000-0000000000f5', kind: 'card_installments', side: 'debt' })]);
        const user: UserEvent = open();
        const dialog: HTMLElement = await openEdit(user, 'Cartão parcelado');
        expect(within(dialog).getByLabelText('Valor da parcela')).toBeInTheDocument();
        expect(within(dialog).queryByText('Conta que paga esta dívida')).not.toBeInTheDocument();
    });
});

describe('dívida: o resto fica como era', () => {
    it('um bem sem parcelas não mostra estimado', async () => {
        fakeNetWorth([netWorthItem()]);
        open();
        expect(await screen.findByRole('button', { name: /^FGTSR\$/ })).toBeInTheDocument();
        expect(screen.queryByText('estimado')).not.toBeInTheDocument();
    });
});
