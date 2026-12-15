import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { sessionIdentity } from '../../../test/fixtures/auth';
import { member, membersList } from '../../../test/fixtures/members';
import { apartment, netWorthItem } from '../../../test/fixtures/net-worth';
import { fakeNetWorth, type FakeNetWorth, type NetWorthRequest } from '../../../test/helpers/net-worth-server';
import { signedInHandlers } from '../../../test/msw/handlers/auth.handlers';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

function open(multi: boolean = false): UserEvent {
    server.use(
        http.get('*/auth/me', (): Response => HttpResponse.json(sessionIdentity({ role: 'editor' }))),
        ...signedInHandlers()
    );
    if (!multi) {
        server.use(http.get('*/members', (): Response => HttpResponse.json(membersList({ members: [member()], invites: [] }))));
    }
    renderRouterAt('/net-worth');
    return userEvent.setup();
}

function writes(fake: FakeNetWorth): readonly NetWorthRequest[] {
    return fake.requests;
}

async function pickKind(user: UserEvent, kind: string): Promise<void> {
    await user.click(await screen.findByRole('button', { name: 'Adicionar' }));
    await user.click(within(screen.getByRole('list', { name: 'Tipo' })).getByRole('button', { name: kind }));
}

async function addItem(user: UserEvent, kind: string, value: string): Promise<void> {
    await user.click(await screen.findByRole('button', { name: 'Adicionar' }));
    await user.click(within(screen.getByRole('list', { name: 'Tipo' })).getByRole('button', { name: kind }));
    await user.type(screen.getByLabelText('Valor'), value);
    await user.click(screen.getByRole('button', { name: 'Salvar' }));
}

async function netValue(): Promise<HTMLElement> {
    return screen.findByRole('region', { name: 'Quanto você tem' });
}

describe('patrimônio: informar um item', () => {
    it('salva só com o tipo e o valor e o número do topo muda na hora', async () => {
        const fake: FakeNetWorth = fakeNetWorth([]);
        const user: UserEvent = open();
        expect(await netValue()).toHaveTextContent('R$ 40.000,00');

        await addItem(user, 'FGTS', '25000');

        expect(await screen.findByText('Item salvo.')).toBeInTheDocument();
        expect(writes(fake)).toEqual([{ method: 'POST', path: '/net-worth/items', body: { kind: 'fgts', valueMinor: 2500000 } }]);
        expect(await netValue()).toHaveTextContent('R$ 65.000,00');
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('mostra a dica do tipo e o link da Fipe para o carro', async () => {
        fakeNetWorth([]);
        const user: UserEvent = open();
        await pickKind(user, 'Carro');
        const dialog: HTMLElement = screen.getByRole('dialog', { name: 'Carro' });
        expect(within(dialog).getByText('O preço na Tabela Fipe.')).toBeInTheDocument();
        expect(within(dialog).getByRole('link', { name: 'Consultar a Tabela Fipe' })).toHaveAttribute('target', '_blank');
        expect(screen.getByLabelText('Valor')).toHaveFocus();
    });

    it('não salva sem o valor e diz o que falta', async () => {
        const fake: FakeNetWorth = fakeNetWorth([]);
        const user: UserEvent = open();
        await pickKind(user, 'FGTS');
        await user.click(screen.getByRole('button', { name: 'Salvar' }));
        expect(await screen.findByText('Informe um valor maior que zero.')).toBeInTheDocument();
        expect(writes(fake)).toEqual([]);
    });

    it('abrir Mais opções antes de digitar o valor não acusa erro no valor (B22)', async () => {
        fakeNetWorth([]);
        const user: UserEvent = open();
        await pickKind(user, 'Outro bem');
        expect(screen.getByLabelText('Valor')).toHaveFocus();

        await user.click(screen.getByRole('button', { name: 'Mais opções' }));

        expect(screen.getByLabelText('Nome')).toBeVisible();
        expect(screen.queryByText('Informe um valor maior que zero.')).not.toBeInTheDocument();
        await user.type(screen.getByLabelText('Valor'), '0');
        await user.clear(screen.getByLabelText('Valor'));
        await user.click(screen.getByRole('button', { name: 'Salvar' }));
        expect(await screen.findByText('Informe um valor maior que zero.')).toBeInTheDocument();
    });

    it('depois do imóvel, oferece a dívida já no tipo certo', async () => {
        fakeNetWorth([]);
        const user: UserEvent = open();
        await addItem(user, 'Imóvel', '400000');

        expect(await screen.findByText('Imóvel salvo. Tem financiamento dele?')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Informar a dívida' }));
        const dialog: HTMLElement = screen.getByRole('dialog', { name: 'Financiamento do imóvel' });
        expect(within(dialog).getByText('O saldo devedor no app do banco, não a soma das parcelas.')).toBeInTheDocument();
    });

    it('em Mais opções, troca o nome e a data; o nome igual ao tipo não vai para a API', async () => {
        const fake: FakeNetWorth = fakeNetWorth([]);
        const user: UserEvent = open();
        await pickKind(user, 'Imóvel');
        await user.click(screen.getByRole('button', { name: 'Mais opções' }));
        expect(screen.getByLabelText('Nome')).toHaveValue('Imóvel');
        expect(screen.queryByText('De quem é')).not.toBeInTheDocument();
        await user.clear(screen.getByLabelText('Nome'));
        await user.type(screen.getByLabelText('Nome'), 'Casa da praia');
        await user.type(screen.getByLabelText('Valor'), '300000');
        await user.click(screen.getByRole('button', { name: 'Salvar' }));
        await screen.findByText('Imóvel salvo. Tem financiamento dele?');
        expect(writes(fake)[0]?.body).toEqual({ kind: 'real_estate', valueMinor: 30000000, name: 'Casa da praia' });
    });

    it('com duas pessoas, mostra De quem é e manda a Conta toda como nulo', async () => {
        const fake: FakeNetWorth = fakeNetWorth([]);
        const user: UserEvent = open(true);
        await pickKind(user, 'FGTS');
        await user.click(screen.getByRole('button', { name: 'Mais opções' }));
        expect(screen.getByText('De quem é')).toBeInTheDocument();
        await user.type(screen.getByLabelText('Valor'), '100');
        await user.click(screen.getByRole('button', { name: 'Salvar' }));
        await screen.findByText('Item salvo.');
        expect(writes(fake)[0]?.body).toEqual({ kind: 'fgts', valueMinor: 10000, holderUserId: null });
    });

    it('mostra o limite de itens quando a API recusa', async () => {
        fakeNetWorth([]);
        server.use(
            http.post('*/net-worth/items', (): Response =>
                HttpResponse.json(
                    { type: 'net_worth.limit_reached', title: 'x', status: 422, detail: 'limit', requestId: 'r1', meta: { limit: 50 } },
                    { status: 422 }
                )
            )
        );
        const user: UserEvent = open();
        await addItem(user, 'FGTS', '100');
        expect(
            await screen.findByText('A conta já tem o máximo de itens ativos. Encerre ou exclua um para adicionar outro.')
        ).toBeInTheDocument();
        expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
});

describe('patrimônio: mudar um item', () => {
    it('Atualizar grava o valor novo e o aviso some', async () => {
        const fake: FakeNetWorth = fakeNetWorth([netWorthItem({ valueDate: '2026-07-20', stale: true })]);
        const user: UserEvent = open();
        await user.click(await screen.findByRole('button', { name: 'Ações de FGTS' }));
        await user.click(screen.getByRole('menuitem', { name: 'Atualizar valor' }));
        expect(screen.getByRole('dialog', { name: 'Atualizar FGTS' })).toHaveTextContent(
            'Último valor: R$ 25.000,00, informado em 20/07/2026.'
        );
        await user.type(screen.getByLabelText('Valor de hoje'), '26000');
        await user.click(screen.getByRole('button', { name: 'Salvar' }));

        expect(await screen.findByText('Valor atualizado.')).toBeInTheDocument();
        expect(writes(fake)).toEqual([
            { method: 'POST', path: '/net-worth/items/00000000-0000-4000-8000-0000000000f1/values', body: { valueMinor: 2600000 } }
        ]);
        expect(screen.queryByText(/atualizado há/)).not.toBeInTheDocument();
    });

    it('Não tenho mais tira da soma e manda para Encerrados', async () => {
        const fake: FakeNetWorth = fakeNetWorth([netWorthItem(), apartment()]);
        const user: UserEvent = open();
        await user.click(await screen.findByRole('button', { name: 'Ações de Apartamento' }));
        await user.click(screen.getByRole('menuitem', { name: 'Não tenho mais' }));
        expect(screen.getByRole('dialog', { name: 'Não tenho mais: Apartamento' })).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Tirar da soma' }));

        expect(await screen.findByRole('button', { name: 'Ver encerrado (1)' })).toBeInTheDocument();
        expect(writes(fake)[0]).toEqual({
            method: 'PATCH',
            path: '/net-worth/items/00000000-0000-4000-8000-0000000000f2',
            body: { endedOn: '2026-11-28' }
        });
        expect(await netValue()).toHaveTextContent('R$ 65.000,00');
    });

    it('Voltar a somar reabre um encerrado', async () => {
        const fake: FakeNetWorth = fakeNetWorth([apartment({ endedOn: '2026-11-01' })]);
        const user: UserEvent = open();
        await user.click(await screen.findByRole('button', { name: 'Ver encerrado (1)' }));
        await user.click(screen.getByRole('button', { name: 'Ações de Apartamento' }));
        await user.click(screen.getByRole('menuitem', { name: 'Voltar a somar' }));
        expect(await screen.findByText('Item de volta na soma.')).toBeInTheDocument();
        expect(writes(fake)[0]?.body).toEqual({ endedOn: null });
    });

    it('Excluir pede confirmação, diz que o histórico some e apaga', async () => {
        const fake: FakeNetWorth = fakeNetWorth([netWorthItem(), apartment()]);
        const user: UserEvent = open();
        await user.click(await screen.findByRole('button', { name: 'Ações de Apartamento' }));
        await user.click(screen.getByRole('menuitem', { name: 'Excluir' }));
        const dialog: HTMLElement = screen.getByRole('dialog', { name: 'Excluir Apartamento?' });
        expect(within(dialog).getByText(/todo o histórico de valores somem/)).toBeInTheDocument();
        await user.click(within(dialog).getByRole('button', { name: 'Excluir item' }));

        expect(await screen.findByText('Item excluído.')).toBeInTheDocument();
        expect(writes(fake)).toEqual([{ method: 'DELETE', path: '/net-worth/items/00000000-0000-4000-8000-0000000000f2', body: null }]);
        expect(screen.queryByText('Apartamento')).not.toBeInTheDocument();
    });

    it('Editar troca o nome', async () => {
        const fake: FakeNetWorth = fakeNetWorth([apartment()]);
        const user: UserEvent = open();
        await user.click(await screen.findByRole('button', { name: 'Ações de Apartamento' }));
        await user.click(screen.getByRole('menuitem', { name: 'Editar' }));
        await user.clear(screen.getByLabelText('Nome'));
        await user.type(screen.getByLabelText('Nome'), 'Apartamento centro');
        await user.click(screen.getByRole('button', { name: 'Salvar' }));
        expect(await screen.findByText('Apartamento centro')).toBeInTheDocument();
        expect(writes(fake)[0]?.body).toEqual({ name: 'Apartamento centro' });
    });
});
