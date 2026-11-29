import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { tokenStore } from '@/shared/lib/api/token-store';
import { problem, sessionIdentity } from '../../../test/fixtures/auth';
import { billingMe, freeBilling } from '../../../test/fixtures/billing';
import { noticesHandlers } from '../../../test/msw/handlers/notices.handlers';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

afterEach((): void => {
    tokenStore.set(null);
});

async function openPreferences(): Promise<HTMLElement> {
    renderRouterAt('/settings/preferences', { signedIn: true });
    return screen.findByRole('region', { name: 'Avisos' });
}

const GROUPS: readonly (readonly [string, string, boolean])[] = [
    ['Resumo da semana', 'Segunda de manhã: proventos, contas da semana e como foram os gastos.', true],
    ['Proventos e vencimentos', 'Hoje cai o provento de ITUB4: cerca de R$ 84,20.', true],
    ['Contas a pagar', 'Amanhã vence Aluguel: R$ 1.800,00.', false],
    ['Objetivos', 'Objetivo atrasado: Reserva. Faltam R$ 2.000,00.', true],
    ['Eventos da carteira', 'Amanhã é a data-com de MXRF11.', true],
    ['Raio-X do mês', 'No dia 1º, o resumo do mês da sua carteira.', true]
];

describe('Avisos por grupo em Preferências', () => {
    it('lista os seis grupos com o nome, o exemplo, o interruptor e a regra de frequência', async () => {
        const card: HTMLElement = await openPreferences();

        for (const [name, example, on] of GROUPS) {
            const toggle: HTMLElement = await within(card).findByRole('switch', { name });
            expect(toggle.getAttribute('aria-checked')).toBe(String(on));
            expect(within(card).getByText(example)).toBeInTheDocument();
        }
        expect(within(card).getAllByRole('switch')).toHaveLength(6);
        expect(
            within(card).getByText('A Vera escreve no máximo uma vez por dia, entre 9h e 21h, e manda um resumo na segunda.')
        ).toBeInTheDocument();
    });

    it('liga um grupo e mostra o novo estado sem recarregar', async () => {
        const user: UserEvent = userEvent.setup();
        const card: HTMLElement = await openPreferences();

        await user.click(await within(card).findByRole('switch', { name: 'Contas a pagar' }));

        expect(await screen.findByText('Você vai receber estes avisos.')).toBeInTheDocument();
        await waitFor((): void => {
            expect(within(card).getByRole('switch', { name: 'Contas a pagar' })).toBeChecked();
        });
    });

    it('quem só lê a conta também muda os próprios avisos', async () => {
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/settings/preferences', { signedIn: true });
        server.use(http.get('*/auth/me', (): Response => HttpResponse.json(sessionIdentity({ role: 'viewer' }))));
        const card: HTMLElement = await screen.findByRole('region', { name: 'Avisos' });

        await user.click(await within(card).findByRole('switch', { name: 'Objetivos' }));

        expect(await screen.findByText('Você não vai mais receber estes avisos.')).toBeInTheDocument();
        await waitFor((): void => {
            expect(within(card).getByRole('switch', { name: 'Objetivos' })).not.toBeChecked();
        });
    });

    it('explica quando a API recusa o grupo', async () => {
        server.use(http.patch('*/notifications/groups', () => HttpResponse.json(problem('notices.unknown_group', 422), { status: 422 })));
        const user: UserEvent = userEvent.setup();
        const card: HTMLElement = await openPreferences();

        await user.click(await within(card).findByRole('switch', { name: 'Objetivos' }));

        expect(await screen.findByText('Este grupo de avisos não existe mais.')).toBeInTheDocument();
    });

    it('nomeia um grupo novo da API de forma genérica', async () => {
        server.use(
            http.get('*/notifications/preferences', () =>
                HttpResponse.json({ items: [], groups: [{ key: 'novo', enabled: true, types: ['x'] }], pausedUntil: null })
            )
        );
        const card: HTMLElement = await openPreferences();

        expect(await within(card).findByRole('switch', { name: 'Outros avisos' })).toBeChecked();
    });
});

describe('Pausa dos avisos', () => {
    it('pausa por 7 dias, mostra a data e volta a avisar com um toque', async () => {
        const user: UserEvent = userEvent.setup();
        const card: HTMLElement = await openPreferences();

        await user.click(await within(card).findByRole('button', { name: 'Pausar por 7 dias' }));

        expect(await within(card).findByText('Avisos pausados até 6 de dezembro')).toBeInTheDocument();
        expect(within(card).getAllByRole('switch')).toHaveLength(6);

        await user.click(within(card).getByRole('button', { name: 'Voltar a avisar' }));

        expect(await within(card).findByRole('button', { name: 'Pausar por 7 dias' })).toBeInTheDocument();
        expect(within(card).queryByText(/Avisos pausados até/)).toBeNull();
    });

    it('mostra o erro quando a pausa falha', async () => {
        server.use(http.post('*/notifications/pause', () => HttpResponse.json(problem('boom', 500), { status: 500 })));
        const user: UserEvent = userEvent.setup();
        const card: HTMLElement = await openPreferences();

        await user.click(await within(card).findByRole('button', { name: 'Pausar por 7 dias' }));

        expect(await screen.findByText('Não foi possível concluir. Tente de novo.')).toBeInTheDocument();
    });
});

describe('Canal dos avisos', () => {
    it('Premium com o número vinculado troca entre WhatsApp e E-mail', async () => {
        server.use(...noticesHandlers({ channel: { current: 'whatsapp', options: ['whatsapp', 'email'] } }));
        const user: UserEvent = userEvent.setup();
        const card: HTMLElement = await openPreferences();
        const choice: HTMLElement = await within(card).findByRole('radiogroup', { name: 'Onde você recebe' });
        expect(within(choice).getByRole('radio', { name: 'WhatsApp' })).toBeChecked();

        await user.click(within(choice).getByRole('radio', { name: 'E-mail' }));

        expect(await screen.findByText('Os avisos vão chegar por e-mail.')).toBeInTheDocument();
        await waitFor((): void => {
            expect(within(choice).getByRole('radio', { name: 'E-mail' })).toBeChecked();
        });
    });

    it('Premium sem o número vinculado recebe por e-mail, com o caminho para vincular', async () => {
        server.use(http.get('*/billing/me', (): Response => HttpResponse.json(billingMe())));
        const card: HTMLElement = await openPreferences();

        expect(await within(card).findByText('E-mail')).toBeInTheDocument();
        expect(await within(card).findByRole('link', { name: 'Vincular o número no WhatsApp' })).toHaveAttribute(
            'href',
            '/settings/whatsapp'
        );
        expect(within(card).queryByText('No Premium, a Vera avisa pelo WhatsApp.')).toBeNull();
    });

    it('Free recebe por e-mail, com a frase do Premium e o link para ver o plano', async () => {
        server.use(http.get('*/billing/me', (): Response => HttpResponse.json(freeBilling())));
        const card: HTMLElement = await openPreferences();

        expect(await within(card).findByText('No Premium, a Vera avisa pelo WhatsApp.')).toBeInTheDocument();
        expect(within(card).getByRole('link', { name: 'Ver o Premium' })).toHaveAttribute('href', '/settings/plan');
        expect(within(card).queryByRole('link', { name: 'Vincular o número no WhatsApp' })).toBeNull();
    });

    it('sem o canal na resposta, a linha do canal não aparece', async () => {
        server.use(...noticesHandlers({ channel: null }));
        const card: HTMLElement = await openPreferences();

        await within(card).findByRole('switch', { name: 'Objetivos' });
        expect(within(card).queryByText('Onde você recebe')).toBeNull();
    });
});

describe('Avisos em Preferências contra a API sem grupos', () => {
    beforeEach((): void => {
        server.use(...noticesHandlers({ legacy: true }));
    });

    it('lista cada tipo com o interruptor no estado da pessoa, sem pausa nem canal', async () => {
        const card: HTMLElement = await openPreferences();

        expect(await within(card).findByRole('switch', { name: 'Débitos da semana' })).toBeChecked();
        expect(within(card).getByRole('switch', { name: 'Véspera do débito' })).not.toBeChecked();
        expect(within(card).getByRole('switch', { name: 'Objetivo atrasado' })).toBeChecked();
        expect(within(card).queryByRole('button', { name: 'Pausar por 7 dias' })).toBeNull();
        expect(within(card).queryByText('Onde você recebe')).toBeNull();
    });

    it('lista os avisos novos da carteira, com o texto de cada um', async () => {
        const card: HTMLElement = await openPreferences();

        expect(await within(card).findByRole('switch', { name: 'Data-com amanhã' })).toBeChecked();
        expect(within(card).getByRole('switch', { name: 'Pagamento de provento hoje' })).toBeChecked();
        expect(within(card).getByRole('switch', { name: 'Assembleia chegando' })).not.toBeChecked();
        expect(within(card).getByRole('switch', { name: 'Vencimento de renda fixa' })).toBeChecked();
        expect(within(card).queryByText('Outros avisos')).toBeNull();
    });

    it('lista o aviso mensal do Raio-X', async () => {
        const card: HTMLElement = await openPreferences();

        expect(await within(card).findByRole('switch', { name: 'Raio-X do mês' })).toBeChecked();
    });

    it('lista o resumo semanal do que mudou', async () => {
        const card: HTMLElement = await openPreferences();

        expect(await within(card).findByRole('switch', { name: 'Resumo semanal: o que mudou' })).toBeChecked();
    });

    it('liga a véspera e avisa', async () => {
        const user: UserEvent = userEvent.setup();
        const card: HTMLElement = await openPreferences();

        await user.click(await within(card).findByRole('switch', { name: 'Véspera do débito' }));

        expect(await screen.findByText('Você vai receber este aviso.')).toBeInTheDocument();
        await waitFor((): void => {
            expect(within(card).getByRole('switch', { name: 'Véspera do débito' })).toBeChecked();
        });
    });

    it('desliga um aviso e mostra o erro quando a API recusa', async () => {
        const user: UserEvent = userEvent.setup();
        const card: HTMLElement = await openPreferences();
        await user.click(await within(card).findByRole('switch', { name: 'Débitos da semana' }));
        expect(await screen.findByText('Você não vai mais receber este aviso.')).toBeInTheDocument();

        server.use(
            http.patch('*/notifications/preferences', () => HttpResponse.json(problem('notices.unknown_type', 422), { status: 422 }))
        );
        await user.click(await within(card).findByRole('switch', { name: 'Objetivo atrasado' }));

        expect(await screen.findByText('Este aviso não existe mais.')).toBeInTheDocument();
    });

    it('mostra o erro de carga e nomeia um tipo desconhecido de forma genérica', async () => {
        server.use(http.get('*/notifications/preferences', () => HttpResponse.json(problem('boom', 500), { status: 500 })));
        const card: HTMLElement = await openPreferences();
        expect(await within(card).findByText('Não foi possível carregar os avisos.')).toBeInTheDocument();
    });

    it('trata um tipo novo da API sem quebrar', async () => {
        server.use(http.get('*/notifications/preferences', () => HttpResponse.json({ items: [{ type: 'novo_tipo', enabled: true }] })));
        const card: HTMLElement = await openPreferences();
        expect(await within(card).findByRole('switch', { name: 'Outros avisos' })).toBeChecked();
    });
});

describe('Página de descadastro', () => {
    it('abre sem sessão, confirma no botão e mostra o aviso que parou', async () => {
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/avisos/sair/token-do-email');

        await user.click(await screen.findByRole('button', { name: 'Parar de receber' }));

        expect(await screen.findByRole('heading', { name: 'Pronto, parou' })).toBeInTheDocument();
        expect(screen.getByText('Você não recebe mais o aviso "Débitos da semana" por e-mail.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Abrir a Vera' })).toBeInTheDocument();
    });

    it('lista os nomes de todos os avisos quando o descadastro agrupa vários tipos', async () => {
        server.use(http.post('*/notifications/unsubscribe/:token', () => HttpResponse.json({ type: 'recurring_week,goal_behind' })));
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/avisos/sair/token-do-email');

        await user.click(await screen.findByRole('button', { name: 'Parar de receber' }));

        expect(await screen.findByText('Você não vai mais receber: Débitos da semana e Objetivo atrasado.')).toBeInTheDocument();
    });

    it('explica quando o link não vale mais', async () => {
        server.use(
            http.post('*/notifications/unsubscribe/:token', () => HttpResponse.json(problem('notices.invalid_token', 404), { status: 404 }))
        );
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/avisos/sair/token-velho');

        await user.click(await screen.findByRole('button', { name: 'Parar de receber' }));

        expect(await screen.findByText(/Este link não vale mais/)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Parar de receber' })).toBeEnabled();
    });
});
