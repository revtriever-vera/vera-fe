import { afterEach, describe, expect, it, onTestFinished, vi, type MockInstance } from 'vitest';
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import type { PluggyConnectOptions } from '@/shared/lib/pluggy-connect';
import { track } from '@/shared/lib/analytics';
import { i18n } from '@/shared/lib/i18n';
import {
    CLIENT_ID,
    DISABLED_SECRET,
    INVALID_SECRET,
    ITEM_NUBANK,
    SECRET_SENTINEL,
    UNAVAILABLE_SECRET
} from '../../../../../test/helpers/connections-api';
import { openConnectionsPage, fillConnectionsForm, submitConnectionsForm } from '../../../../../test/helpers/open-connections';
import { problemBody } from '../../../../../test/helpers/rules-api';
import { server } from '../../../../../test/msw/server';

vi.mock('@/shared/lib/pluggy-connect', () => ({
    openPluggyConnect: (options: PluggyConnectOptions) => {
        expect(options.connectorId).toBe(17);
        queueMicrotask(() => {
            options.onSuccess(ITEM_NUBANK);
        });
        return Promise.resolve({ close: (): Promise<void> => Promise.resolve() });
    }
}));

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    void i18n.changeLanguage('pt-BR');
    window.localStorage.clear();
});

describe('ConnectionsPage: retomada do tutorial', () => {
    it.each([
        [1, '2. Crie a aplicação e copie as chaves'],
        [2, '3. Cole as chaves na Vera']
    ] as const)('mostra a etapa seguinte ao voltar depois do passo %i', async (done, title) => {
        const scroll: MockInstance = vi.spyOn(HTMLLIElement.prototype, 'scrollIntoView');
        onTestFinished(() => {
            scroll.mockRestore();
        });
        const { user } = await openConnectionsPage();
        await user.click(screen.getByRole('checkbox', { name: `Marcar o passo ${String(done)} como feito` }));
        expect(scroll).not.toHaveBeenCalled();
        cleanup();

        const { user: resumedUser } = await openConnectionsPage();
        const step: HTMLElement = screen.getByRole('listitem', { current: 'step' });
        expect(step).toHaveTextContent(title);
        expect(screen.getByRole('checkbox', { name: 'Marcar o passo 1 como feito' })).toBeChecked();
        expect(screen.getByRole('checkbox', { name: 'Marcar o passo 2 como feito' })).toHaveProperty('checked', done === 2);
        expect(scroll.mock.contexts.at(-1)).toBe(step);
        const field: HTMLElement = screen.getByLabelText('Client ID');
        await resumedUser.type(field, CLIENT_ID);
        expect(field).toHaveFocus();
        expect(scroll).toHaveBeenCalledTimes(1);
    });
});

it('traz a ação de conectar para a tela ao salvar, sem abrir a janela', async () => {
    const scroll: MockInstance = vi.spyOn(HTMLButtonElement.prototype, 'scrollIntoView');
    onTestFinished(() => {
        scroll.mockRestore();
    });
    const { user, api } = await openConnectionsPage();
    await fillConnectionsForm(user, SECRET_SENTINEL);
    expect(scroll).not.toHaveBeenCalled();
    await submitConnectionsForm(user);
    const connect: HTMLElement = await screen.findByRole('button', { name: 'Conectar banco (Open Finance)' });
    await waitFor(() => {
        expect(scroll.mock.contexts.at(-1)).toBe(connect);
    });
    expect(api.added).toEqual([]);
    expect(connect).toBeEnabled();
});

describe('ConnectionsPage: primeiro uso', () => {
    it('abre o tutorial com quatro passos, links diretos e sem Item ID', async () => {
        await openConnectionsPage();
        const tutorial: HTMLElement = screen.getByRole('region', { name: 'Passo a passo da sincronização automática' });
        expect(within(tutorial).getAllByRole('heading', { level: 3 })).toHaveLength(4);
        const meu: HTMLElement = screen.getByRole('link', { name: /^Conectar bancos/ });
        expect(meu).toHaveAttribute('href', 'https://meu.pluggy.ai');
        expect(meu).toHaveAttribute('target', '_blank');
        expect(meu).toHaveAttribute('rel', 'noopener noreferrer');
        expect(screen.getByRole('link', { name: /^Painel/ })).toHaveAttribute('href', 'https://dashboard.pluggy.ai');
        expect(screen.getByRole('link', { name: /^Personalização/ })).toHaveAttribute('href', 'https://dashboard.pluggy.ai/customization');
        expect(screen.getByRole('link', { name: /^Aplicações/ })).toHaveAttribute('href', 'https://dashboard.pluggy.ai/applications');
        expect(screen.getByText('MeuPluggy')).toBeInTheDocument();
        expect(screen.queryByLabelText('Item IDs')).not.toBeInTheDocument();
    });
    it('registra o clique nos links do tutorial', async () => {
        const { user } = await openConnectionsPage();

        await user.click(screen.getByRole('link', { name: /^Painel/ }));

        expect(track).toHaveBeenCalledWith('spending_pluggy_link_clicked', { target: 'dashboard' });
    });

    it('cola as duas chaves juntas e conecta pelo retorno da janela', async () => {
        const { user, api } = await openConnectionsPage();
        await user.click(screen.getByLabelText('Client ID'));
        await user.paste('Client Secret: ' + SECRET_SENTINEL + ' / Client ID: ' + CLIENT_ID);
        expect(screen.getByLabelText('Client ID')).toHaveValue(CLIENT_ID);
        expect(screen.getByLabelText('Client Secret')).toHaveValue(SECRET_SENTINEL);
        await submitConnectionsForm(user);
        await user.click(await screen.findByRole('button', { name: 'Conectar banco (Open Finance)' }));
        expect(await screen.findByText('Nubank', { selector: 'b' })).toBeVisible();
        expect(await screen.findByText('Banco conectado')).toBeVisible();
        expect(api.saved).toEqual([{ clientId: CLIENT_ID, clientSecret: SECRET_SENTINEL }]);
        expect(api.added).toEqual([[ITEM_NUBANK]]);
        expect(track).toHaveBeenCalledWith('spending_credentials_saved');
        expect(track).toHaveBeenCalledWith('spending_items_added', { connected: 1, failed: 0 });
    });
});

describe('ConnectionsPage: acompanhamento da sincronização', () => {
    it('mostra as conexões sincronizando e depois ativas e atualizadas hoje', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const { user } = await openConnectionsPage({ settleOnGet: 4 }, true);

        await fillConnectionsForm(user, SECRET_SENTINEL);
        await submitConnectionsForm(user);
        await user.click(await screen.findByRole('button', { name: 'Conectar banco (Open Finance)' }));
        expect(await screen.findAllByText('sincronizando…')).toHaveLength(1);
        await vi.advanceTimersByTimeAsync(9000);
        expect(await screen.findAllByText(/atualizado hoje/)).toHaveLength(1);
        expect(screen.getAllByText('ativo')).toHaveLength(1);
    });

    it('para de consultar depois de 2 minutos e avisa para voltar mais tarde', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const { user, api } = await openConnectionsPage({}, true);

        await fillConnectionsForm(user, SECRET_SENTINEL);
        await submitConnectionsForm(user);
        await user.click(await screen.findByRole('button', { name: 'Conectar banco (Open Finance)' }));
        await screen.findAllByText('sincronizando…');
        await vi.advanceTimersByTimeAsync(130_000);

        expect(await screen.findByText('Ainda sincronizando, volte em alguns minutos.')).toBeInTheDocument();
        const stopped: number = api.gets;
        await vi.advanceTimersByTimeAsync(20_000);
        expect(api.gets).toBe(stopped);
    });
});

describe('ConnectionsPage: erros ao conectar', () => {
    it('mostra a recusa da credencial no campo do segredo, não envia itens e limpa o segredo', async () => {
        const { user, api } = await openConnectionsPage();

        await fillConnectionsForm(user, INVALID_SECRET);
        await submitConnectionsForm(user);

        expect(await screen.findByText(/Credenciais inválidas/)).toBeInTheDocument();
        expect(api.added).toEqual([]);
        expect(screen.getByLabelText('Client Secret')).toHaveValue('');
        expect(screen.getByLabelText('Client Secret')).toHaveAttribute('aria-invalid', 'true');
    });

    it('avisa quando o serviço de sincronização não responde', async () => {
        const { user } = await openConnectionsPage();

        await fillConnectionsForm(user, UNAVAILABLE_SECRET);
        await submitConnectionsForm(user);

        expect(await screen.findByText('O serviço de sincronização não respondeu')).toBeInTheDocument();
        expect(screen.getByText('Nada foi perdido. Tente de novo em instantes.')).toBeInTheDocument();
    });

    it('explica que a integração não está disponível nesta instalação', async () => {
        const { user } = await openConnectionsPage();

        await fillConnectionsForm(user, DISABLED_SECRET);
        await submitConnectionsForm(user);

        expect(await screen.findByText('Integração ainda não disponível nesta instalação')).toBeInTheDocument();
    });

    it('mostra o toast padrão no 429', async () => {
        const { user } = await openConnectionsPage();
        server.use(
            http.put('*/spending/connections/credentials', () =>
                HttpResponse.json(problemBody('core.too_many_attempts', 429), { status: 429 })
            )
        );

        await fillConnectionsForm(user, SECRET_SENTINEL);
        await submitConnectionsForm(user);

        expect(await screen.findByText('Muitas tentativas seguidas. Espere um pouco e tente de novo.')).toBeInTheDocument();
    });

    it('valida os campos antes de enviar e põe o foco no primeiro erro', async () => {
        const { user, api } = await openConnectionsPage();

        await submitConnectionsForm(user);

        expect(await screen.findByText('O Client ID é um código no formato 3f9a1c2e-…')).toBeInTheDocument();
        expect(screen.getByText('Informe o Client Secret.')).toBeInTheDocument();
        expect(api.saved).toEqual([]);
        await waitFor(() => {
            expect(screen.getByLabelText('Client ID')).toHaveFocus();
        });
    });
});

it('orienta a ligar o conector e permite corrigir', async () => {
    const { user, api } = await openConnectionsPage();
    server.use(
        http.put('*/spending/connections/credentials', () =>
            HttpResponse.json(problemBody('connections.connector_disabled', 422), { status: 422 })
        )
    );
    await fillConnectionsForm(user, SECRET_SENTINEL);
    await submitConnectionsForm(user);
    expect(await screen.findByText('Ligue o MeuPluggy em Personalização › Conectores e tente de novo.')).toBeInTheDocument();
    expect(screen.getByLabelText('Client Secret')).toHaveValue('');
    expect(api.added).toEqual([]);
});
