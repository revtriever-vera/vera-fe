import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { InboxItem } from '@/features/spending/inbox/types';
import { sessionIdentity } from '../../../test/fixtures/auth';
import { freeBilling } from '../../../test/fixtures/billing';
import { accountView } from '../../../test/fixtures/spending';
import {
    INBOX_ADDRESS,
    confirmResult,
    inboxAddress,
    inboxItem,
    inboxItems,
    inboxProblem,
    inboxSender,
    readyAttachment
} from '../../../test/fixtures/spending-inbox';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

const PATH: string = '/spending/inbox';

function withItems(...items: InboxItem[]): void {
    server.use(
        http.get('*/spending/inbox/address', () => HttpResponse.json(inboxAddress())),
        http.get('*/spending/inbox/items', () => HttpResponse.json(inboxItems(...items)))
    );
}

async function itemCard(subject: string): Promise<HTMLElement> {
    const heading: HTMLElement = await screen.findByRole('heading', { name: subject, level: 3 });
    const card: HTMLElement | null = heading.closest('li');
    if (card === null) {
        throw new Error('item sem cartão');
    }
    return card;
}

describe('Extrato por e-mail: endereço e conferência', () => {
    it('mostra o endereço com Copiar, o interruptor e o pedido de confirmação para trocar', async () => {
        const user: UserEvent = userEvent.setup();
        withItems();
        server.use(
            http.post('*/spending/inbox/address/rotate', () =>
                HttpResponse.json(inboxAddress({ address: 'extrato+novo@inbox.example.com' }))
            )
        );
        renderRouterAt(PATH, { signedIn: true });

        expect(await screen.findByText(INBOX_ADDRESS)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Copiar endereço' })).toBeInTheDocument();
        expect(screen.getByRole('switch', { name: 'Receber extratos por e-mail' })).toBeChecked();
        await user.click(screen.getByRole('button', { name: 'Trocar endereço' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Trocar o endereço?' });
        await user.click(within(dialog).getByRole('button', { name: 'Trocar endereço' }));

        expect(await screen.findByText('extrato+novo@inbox.example.com')).toBeInTheDocument();
    });

    it('desliga o recebimento pelo interruptor', async () => {
        const user: UserEvent = userEvent.setup();
        let sent: unknown = null;
        withItems();
        server.use(
            http.patch('*/spending/inbox/address', async ({ request }) => {
                sent = await request.json();
                return HttpResponse.json(inboxAddress({ enabled: false }));
            })
        );
        renderRouterAt(PATH, { signedIn: true });

        await user.click(await screen.findByRole('switch', { name: 'Receber extratos por e-mail' }));

        expect(await screen.findByText(/os e-mails para este endereço são recusados/)).toBeInTheDocument();
        expect(sent).toEqual({ enabled: false });
    });

    it('sem o recebimento configurado, explica e não mostra o endereço', async () => {
        renderRouterAt(PATH, { signedIn: true });

        expect(await screen.findByText('O recebimento por e-mail ainda não está ligado nesta instalação.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Copiar endereço' })).not.toBeInTheDocument();
    });

    it('sem nada recebido, mostra o estado vazio com o próximo passo', async () => {
        withItems();
        renderRouterAt(PATH, { signedIn: true });

        expect(await screen.findByRole('heading', { name: 'Nada chegou ainda' })).toBeInTheDocument();
    });

    it('com a lista fora do ar, avisa e tenta de novo', async () => {
        const user: UserEvent = userEvent.setup();
        let calls: number = 0;
        server.use(
            http.get('*/spending/inbox/items', () => {
                calls += 1;
                return calls === 1
                    ? HttpResponse.json(inboxProblem('core.internal', 500), { status: 500 })
                    : HttpResponse.json(inboxItems(inboxItem()));
            })
        );
        renderRouterAt(PATH, { signedIn: true });

        expect(await screen.findByText('Não foi possível carregar o que chegou.')).toBeInTheDocument();
        await user.click(screen.getAllByRole('button', { name: 'Tentar de novo' })[0] ?? document.body);

        expect(await screen.findByRole('heading', { name: 'Seu extrato chegou' })).toBeInTheDocument();
    });
});

describe('Extrato por e-mail: salvar nos gastos', () => {
    it('confere o extrato pronto e salva na conta sugerida', async () => {
        const user: UserEvent = userEvent.setup();
        let body: unknown = null;
        withItems(inboxItem({ attachments: [readyAttachment({ suggestedAccountId: 'acc-1' })] }));
        server.use(
            http.get('*/spending/accounts', () => HttpResponse.json({ accounts: [accountView({ id: 'acc-1', name: 'Nubank Cartão' })] })),
            http.post('*/spending/inbox/items/:id/confirm', async ({ request }) => {
                body = await request.json();
                return HttpResponse.json(confirmResult());
            })
        );
        renderRouterAt(PATH, { signedIn: true });

        const card: HTMLElement = await itemCard('Seu extrato chegou');
        expect(within(card).getByText('Banco Exemplo')).toBeInTheDocument();
        expect(within(card).getByText('42 transações · 28/10 a 27/11')).toBeInTheDocument();
        await user.click(within(card).getByRole('button', { name: 'Salvar nos gastos' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Salvar nos gastos' });
        expect(await within(dialog).findByText('Sugerida pela Vera')).toBeInTheDocument();
        await user.click(within(dialog).getByRole('button', { name: 'Salvar nos gastos' }));

        expect(await screen.findByText('42 transações novas em Nubank Cartão')).toBeInTheDocument();
        expect(body).toEqual({ accountId: 'acc-1' });
    });

    it('sem conta escolhida, pede a conta antes de salvar', async () => {
        const user: UserEvent = userEvent.setup();
        withItems(inboxItem());
        server.use(http.get('*/spending/accounts', () => HttpResponse.json({ accounts: [accountView()] })));
        renderRouterAt(PATH, { signedIn: true });

        await user.click(within(await itemCard('Seu extrato chegou')).getByRole('button', { name: 'Salvar nos gastos' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Salvar nos gastos' });
        await user.click(await within(dialog).findByRole('button', { name: 'Salvar nos gastos' }));

        expect(await within(dialog).findByText('Escolha a conta.')).toBeInTheDocument();
    });

    it('desfaz o que acabou de salvar', async () => {
        const user: UserEvent = userEvent.setup();
        let undone: string | null = null;
        withItems(inboxItem());
        server.use(
            http.post('*/spending/inbox/items/:id/confirm', () => HttpResponse.json(confirmResult())),
            http.delete('*/spending/imports/:id', ({ params }) => {
                undone = String(params['id']);
                return HttpResponse.json({ removed: 42 });
            })
        );
        renderRouterAt(PATH, { signedIn: true });

        await user.click(within(await itemCard('Seu extrato chegou')).getByRole('button', { name: 'Salvar nos gastos' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Salvar nos gastos' });
        await user.type(await within(dialog).findByLabelText('Nome da conta nova'), ' Cartão');
        await user.click(within(dialog).getByRole('button', { name: 'Salvar nos gastos' }));
        await user.click(await screen.findByRole('button', { name: 'Desfazer o que foi salvo em Nubank Cartão' }));

        await waitFor(() => {
            expect(undone).toBe('imp-email-1');
        });
    });
});

describe('Extrato por e-mail: os outros casos do que chegou', () => {
    it('confirmação do Gmail mostra o código com Copiar e nenhum link', async () => {
        withItems(
            inboxItem({
                subject: 'Confirmação de encaminhamento',
                status: 'forwarding_confirmation',
                forwardingCode: '845120394',
                attachments: []
            })
        );
        renderRouterAt(PATH, { signedIn: true });

        const card: HTMLElement = await itemCard('Confirmação de encaminhamento');
        expect(within(card).getByText('845120394')).toBeInTheDocument();
        expect(within(card).getByRole('button', { name: 'Copiar código' })).toBeInTheDocument();
        expect(within(card).queryAllByRole('link')).toHaveLength(0);
    });

    it('remetente novo: aceitar lê o e-mail e avisa', async () => {
        const user: UserEvent = userEvent.setup();
        let accepted: boolean = false;
        withItems(inboxItem({ status: 'new_sender', senderStatus: 'new', attachments: [] }));
        server.use(
            http.post('*/spending/inbox/items/:id/accept-sender', () => {
                accepted = true;
                return HttpResponse.json(inboxItem({ status: 'received' }));
            })
        );
        renderRouterAt(PATH, { signedIn: true });

        await user.click(within(await itemCard('Seu extrato chegou')).getByRole('button', { name: 'Aceitar este remetente' }));

        expect(await screen.findByText('Remetente aceito. A Vera está lendo o e-mail.')).toBeInTheDocument();
        expect(accepted).toBe(true);
    });

    it('PDF com senha explica o que fazer, sem salvar', async () => {
        withItems(inboxItem({ status: 'unreadable', statusReason: 'password_protected', attachments: [] }));
        renderRouterAt(PATH, { signedIn: true });

        const card: HTMLElement = await itemCard('Seu extrato chegou');
        expect(within(card).getByText('O PDF veio com senha. Abra, salve sem senha e mande de novo.')).toBeInTheDocument();
        expect(within(card).queryByRole('button', { name: 'Salvar nos gastos' })).not.toBeInTheDocument();
    });

    it('sem permissão, Ler este arquivo lê só aquele item', async () => {
        const user: UserEvent = userEvent.setup();
        let read: string | null = null;
        withItems(inboxItem({ status: 'needs_permission', statusReason: 'attachments_permission_off', attachments: [] }));
        server.use(
            http.post('*/spending/inbox/items/:id/read', ({ params }) => {
                read = String(params['id']);
                return HttpResponse.json(inboxItem());
            })
        );
        renderRouterAt(PATH, { signedIn: true });

        await user.click(within(await itemCard('Seu extrato chegou')).getByRole('button', { name: 'Ler este arquivo' }));

        await waitFor(() => {
            expect(read).toBe(inboxItem().id);
        });
    });

    it('com a cota estourada no Free, mostra o limite e Ver o Premium', async () => {
        withItems(inboxItem({ status: 'cap_reached', statusReason: 'monthly_cap', attachments: [] }));
        server.use(http.get('*/billing/me', () => HttpResponse.json(freeBilling())));
        renderRouterAt(PATH, { signedIn: true });

        const card: HTMLElement = await itemCard('Seu extrato chegou');
        expect(await within(card).findByText('O limite de IA do mês acabou.')).toBeInTheDocument();
        expect(within(card).getByRole('link', { name: 'Ver o Premium' })).toBeInTheDocument();
    });

    it('com a cota estourada no Premium, mostra a pausa e Ler agora', async () => {
        withItems(inboxItem({ status: 'cap_reached', statusReason: 'monthly_cap', attachments: [] }));
        renderRouterAt(PATH, { signedIn: true });

        const card: HTMLElement = await itemCard('Seu extrato chegou');
        expect(await within(card).findByText('O limite de IA do mês acabou.')).toBeInTheDocument();
        expect(within(card).queryByRole('link', { name: 'Ver o Premium' })).not.toBeInTheDocument();
        expect(within(card).getByRole('button', { name: 'Ler agora' })).toBeInTheDocument();
    });

    it('descartar pede confirmação e apaga o e-mail', async () => {
        const user: UserEvent = userEvent.setup();
        let discarded: boolean = false;
        withItems(inboxItem());
        server.use(
            http.delete('*/spending/inbox/items/:id', () => {
                discarded = true;
                return new HttpResponse(null, { status: 204 });
            })
        );
        renderRouterAt(PATH, { signedIn: true });

        await user.click(within(await itemCard('Seu extrato chegou')).getByRole('button', { name: 'Descartar' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Descartar este e-mail?' });
        await user.click(within(dialog).getByRole('button', { name: 'Descartar e-mail' }));

        expect(await screen.findByText('E-mail descartado.')).toBeInTheDocument();
        expect(discarded).toBe(true);
    });
});

describe('Extrato por e-mail: papel Leitura e remetentes', () => {
    it('Leitura vê a lista com os botões desabilitados e a explicação, sem o endereço', async () => {
        withItems(inboxItem());
        renderRouterAt(PATH, { signedIn: true });
        server.use(http.get('*/auth/me', () => HttpResponse.json(sessionIdentity({ role: 'viewer' }))));

        const card: HTMLElement = await itemCard('Seu extrato chegou');
        expect(within(card).getByRole('button', { name: 'Salvar nos gastos' })).toBeDisabled();
        expect(within(card).getByRole('button', { name: 'Descartar' })).toBeDisabled();
        expect(screen.getByText('Só o Dono ou um Editor vê o endereço da conta e confere o que chegou.')).toBeInTheDocument();
        expect(screen.queryByText(INBOX_ADDRESS)).not.toBeInTheDocument();
    });

    it('remove um remetente aceito', async () => {
        const user: UserEvent = userEvent.setup();
        withItems();
        server.use(
            http.get('*/spending/inbox/senders', () => HttpResponse.json({ senders: [inboxSender()] })),
            http.delete('*/spending/inbox/senders/:id', () => new HttpResponse(null, { status: 204 }))
        );
        renderRouterAt(PATH, { signedIn: true });

        await user.click(await screen.findByRole('button', { name: 'Remover faturas@banco-exemplo.com.br' }));

        expect(await screen.findByText('Remetente removido. O próximo e-mail dele chega como remetente novo.')).toBeInTheDocument();
    });

    it('liga a leitura dos PDFs e das imagens', async () => {
        const user: UserEvent = userEvent.setup();
        let sent: unknown = null;
        withItems();
        server.use(
            http.patch('*/spending/inbox/settings', async ({ request }) => {
                sent = await request.json();
                return HttpResponse.json({ readAttachmentsWithModel: true, updatedAt: '2026-11-29T12:00:00.000Z' });
            })
        );
        renderRouterAt(PATH, { signedIn: true });

        await user.click(await screen.findByRole('switch', { name: 'Ler com a Vera os PDFs e as imagens' }));

        expect(await screen.findByText('Leitura dos PDFs e das imagens ligada.')).toBeInTheDocument();
        expect(sent).toEqual({ readAttachmentsWithModel: true });
    });
});
