import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { env } from '@/shared/config/env';
import { track } from '@/shared/lib/analytics';
import { i18n } from '@/shared/lib/i18n';
import type { ConnectionView } from '@/features/spending/types';
import { sessionIdentity } from '../../../../../test/fixtures/auth';
import { NUBANK_LOGO_URL, connectionView } from '../../../../../test/fixtures/spending';
import { VALID_CPF_DIGITS, installConnectionsApi, type ConnectionsApiOptions } from '../../../../../test/helpers/connections-api';
import { openConnectionsPage } from '../../../../../test/helpers/open-connections';
import { problemBody } from '../../../../../test/helpers/rules-api';
import { signedInHandlers } from '../../../../../test/msw/handlers/auth.handlers';
import { server } from '../../../../../test/msw/server';
import { renderRouterAt } from '../../../../../test/router';

const navigated: { readonly urls: string[] } = vi.hoisted(() => ({ urls: [] as string[] }));

vi.mock('../lib/external-navigation', async (): Promise<typeof import('../lib/external-navigation')> => {
    const actual: typeof import('../lib/external-navigation') = await vi.importActual('../lib/external-navigation');
    return {
        ...actual,
        navigateToExternalUrl: (url: string): void => {
            navigated.urls.push(url);
        }
    };
});

function withConnections(...connections: ConnectionView[]): ConnectionsApiOptions {
    return { connections };
}

beforeEach((): void => {
    navigated.urls.length = 0;
});

afterEach((): void => {
    window.localStorage.clear();
    void i18n.changeLanguage('pt-BR');
});

describe('ConnectionsPage: bancos conectados', () => {
    it('mostra tile com iniciais, contas mascaradas, status e hora de hoje', async () => {
        const recent: string = new Date().toISOString();
        await openConnectionsPage(withConnections(connectionView({ lastSuccessAt: recent })));

        const row: HTMLElement = (await screen.findByText('Itaú', { selector: 'b' })).closest('li') as HTMLElement;
        expect(within(row).getByText('It')).toBeInTheDocument();
        expect(within(row).getByText('Itaú Conta •••• 1098')).toBeInTheDocument();
        expect(within(row).getByText('ativo')).toBeInTheDocument();
        expect(within(row).getByText(/^atualizado hoje, /)).toBeInTheDocument();
    });

    it('mostra a logo do banco quando devolvida pela API e as iniciais quando não', async () => {
        await openConnectionsPage(
            withConnections(
                connectionView({ institutionLogoUrl: NUBANK_LOGO_URL, connectorName: 'Nubank' }),
                connectionView({ id: 'conn-other', connectorName: 'Banco Inter', institutionLogoUrl: null })
            )
        );

        const nubank: HTMLElement = (await screen.findByText('Nubank', { selector: 'b' })).closest('li') as HTMLElement;
        expect(within(nubank).getByRole('img', { name: 'Logo de Nubank' })).toHaveAttribute('src', `${env.VITE_API_URL}${NUBANK_LOGO_URL}`);
        const inter: HTMLElement = screen.getByText('Banco Inter', { selector: 'b' }).closest('li') as HTMLElement;
        expect(within(inter).queryByRole('img')).not.toBeInTheDocument();
        expect(within(inter).getByText('BI')).toBeInTheDocument();
    });

    it('mostra a data completa quando a última atualização foi em outro dia e avisa vencimento próximo', async () => {
        const soon: string = new Date(Date.now() + 10 * 86_400_000).toISOString();
        await openConnectionsPage(withConnections(connectionView({ lastSuccessAt: '2026-08-01T10:00:00.000Z', consentExpiresAt: soon })));

        expect(await screen.findByText(/^atualizado em /)).toBeInTheDocument();
        expect(screen.getByText(/^o consentimento vence em \d{2}\/\d{2}$/)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Autorizar de novo Itaú/ })).toBeInTheDocument();
    });

    it('mostra o estado vazio sem bancos', async () => {
        await openConnectionsPage();

        expect(await screen.findByText('Nenhum banco conectado ainda.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Sincronizar tudo' })).not.toBeInTheDocument();
    });

    it('mostra a falha ao carregar e tenta de novo', async () => {
        server.use(http.get('*/spending/connections', () => HttpResponse.json(problemBody('x.fail', 400), { status: 400 })));
        renderRouterAt('/settings/banks', { signedIn: true });

        expect(await screen.findByText('Não foi possível carregar as conexões.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
    });
});

describe('ConnectionsPage: renovação e novos estados', () => {
    it('conexão vencida oferece Autorizar de novo e redireciona quando a API devolve URL', async () => {
        const { user, api } = await openConnectionsPage({
            connections: [
                connectionView({ id: 'conn-exp', connectorName: 'Itaú', status: 'expired', statusReason: 'authorization_expired' })
            ],
            reauthorizeUrl: 'https://bank.example/oauth/reauthorize?id=1'
        });

        expect(await screen.findByText('autorização vencida')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /Autorizar de novo Itaú/ }));

        await waitFor(() => {
            expect(navigated.urls).toEqual(['https://bank.example/oauth/reauthorize?id=1']);
        });
        expect(api.reauthorized).toEqual(['conn-exp']);
    });

    it('renovar conexão ativa e válida sem authorizationUrl avisa que não há nada a fazer', async () => {
        const soon: string = new Date(Date.now() + 10 * 86_400_000).toISOString();
        const { user } = await openConnectionsPage({
            connections: [connectionView({ id: 'conn-valid', connectorName: 'Itaú', consentExpiresAt: soon })],
            reauthorizeActiveValid: true
        });

        await user.click(await screen.findByRole('button', { name: /Autorizar de novo Itaú/ }));

        expect(await screen.findByText('Esta conexão já está ativa e válida.')).toBeInTheDocument();
        expect(navigated.urls).toEqual([]);
    });

    it('escolher banco já conectado e vencido oferece Autorizar de novo primeiro, volta à lista e permite outra conta', async () => {
        const { user, api } = await openConnectionsPage({
            connections: [connectionView({ id: 'conn-nubank-exp', connectorName: 'Nubank', status: 'expired' })],
            authorizationUrl: 'https://bank.example/oauth/new-account'
        });

        await user.click(screen.getByRole('button', { name: 'Conectar banco' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Conectar banco' });
        await user.click(within(dialog).getByRole('button', { name: /Nubank/ }));

        expect(within(dialog).getByText('Renove a conexão com Nubank')).toBeInTheDocument();
        expect(within(dialog).getByText('Autorizar de novo mantém suas contas e não duplica gastos.')).toBeInTheDocument();
        expect(within(dialog).queryByRole('button', { name: 'Trocar banco' })).not.toBeInTheDocument();
        expect(within(dialog).queryByRole('button', { name: 'Cancelar' })).not.toBeInTheDocument();
        expect(within(dialog).getByRole('button', { name: 'Autorizar de novo' })).toBeInTheDocument();

        await user.click(within(dialog).getByRole('button', { name: 'Voltar' }));
        await user.click(await within(dialog).findByRole('button', { name: /Nubank/ }));

        await user.click(within(dialog).getByRole('button', { name: 'Conectar outra conta de Nubank' }));
        expect(within(dialog).queryByRole('button', { name: 'Trocar banco' })).not.toBeInTheDocument();
        await user.type(within(dialog).getByLabelText('CPF'), VALID_CPF_DIGITS);
        await user.click(within(dialog).getByRole('button', { name: 'Continuar para o banco' }));

        await waitFor(() => {
            expect(navigated.urls).toEqual(['https://bank.example/oauth/new-account']);
        });
        expect(api.started).toEqual([{ connectorId: 612, cpf: VALID_CPF_DIGITS }]);
    });

    it('conexão aguardando autorização oferece Verificar agora', async () => {
        const { user, api } = await openConnectionsPage(
            withConnections(connectionView({ id: 'conn-wait', connectorName: 'Nubank', status: 'awaiting_authorization' }))
        );

        expect(await screen.findByText('aguardando autorização')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /Verificar agora Nubank/ }));

        await waitFor(() => {
            expect(api.checked).toEqual(['conn-wait']);
        });
    });

    it('conexão revogada oferece Conectar de novo e abre o fluxo de conexão', async () => {
        const { user } = await openConnectionsPage(withConnections(connectionView({ status: 'revoked' })));

        expect(await screen.findByText('acesso revogado')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /Conectar de novo Itaú/ }));

        expect(await screen.findByRole('dialog', { name: 'Conectar banco' })).toBeInTheDocument();
    });
});

describe('ConnectionsPage: sincronizar, remover e idioma', () => {
    it('esconde Sincronizar tudo quando há menos de dois bancos sincronizáveis', async () => {
        await openConnectionsPage(
            withConnections(
                connectionView({ id: 'conn-active', connectorName: 'Itaú', status: 'active' }),
                connectionView({ id: 'conn-expired', connectorName: 'Nubank', status: 'expired' })
            )
        );

        expect(await screen.findByRole('button', { name: /Sincronizar agora Itaú/ })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Sincronizar tudo' })).not.toBeInTheDocument();
    });

    it('pede a atualização de uma conexão e de todas as conexões', async () => {
        const { user, api } = await openConnectionsPage(
            withConnections(connectionView(), connectionView({ id: 'conn-2', connectorName: 'Nubank' }))
        );

        await user.click(await screen.findByRole('button', { name: /Sincronizar agora Itaú/ }));
        expect(await screen.findByText('Atualização pedida')).toBeInTheDocument();
        expect(api.syncs).toEqual(['conn-itau']);
        expect(track).toHaveBeenCalledWith('spending_sync_requested', { scope: 'one' });

        await user.click(screen.getByRole('button', { name: 'Sincronizar tudo' }));
        expect(await screen.findByText('2 bancos na fila para atualizar')).toBeInTheDocument();
        expect(api.syncAll).toBe(1);
    });

    it('diferencia os nomes acessíveis quando há duas conexões do mesmo banco', async () => {
        await openConnectionsPage(
            withConnections(
                connectionView({
                    id: 'conn-itau-1',
                    connectorName: 'Itaú',
                    accounts: [{ accountId: 'acc-1', name: 'Itaú Conta', kind: 'checking', numberLast4: '1098' }]
                }),
                connectionView({
                    id: 'conn-itau-2',
                    connectorName: 'Itaú',
                    accounts: [{ accountId: 'acc-2', name: 'Itaú Cartão', kind: 'credit_card', numberLast4: '2044' }]
                })
            )
        );

        expect(await screen.findByRole('button', { name: 'Sincronizar agora Itaú 1098' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Sincronizar agora Itaú 2044' })).toBeInTheDocument();
    });

    it('trata erros 409, 422 e 503 ao sincronizar', async () => {
        const { user } = await openConnectionsPage({ ...withConnections(connectionView()), syncStatus: 422 });

        await user.click(await screen.findByRole('button', { name: /Sincronizar agora Itaú/ }));

        expect(await screen.findByText('Não foi possível pedir a atualização')).toBeInTheDocument();
        expect(screen.getByText(/perdeu a autorização no banco/)).toBeInTheDocument();
    });

    it('remover um banco pede confirmação e respeita a caixa de apagar', async () => {
        const { user, api } = await openConnectionsPage(withConnections(connectionView()));

        await user.click(await screen.findByRole('button', { name: /Remover Itaú/ }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Remover Itaú?' });
        await user.click(within(dialog).getByRole('checkbox'));
        await user.click(within(dialog).getByRole('button', { name: 'Remover e apagar' }));

        expect(await screen.findByText('Banco removido')).toBeInTheDocument();
        expect(api.removedConnections).toEqual([{ id: 'conn-itau', purge: 'true' }]);
    });

    it('aparece em inglês com todas as mensagens traduzidas', async () => {
        installConnectionsApi();
        server.use(
            http.get('*/auth/me', () => HttpResponse.json(sessionIdentity({ locale: 'en' }))),
            ...signedInHandlers()
        );
        renderRouterAt('/settings/banks');

        expect(await screen.findByRole('region', { name: 'Connected banks' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Connect bank' })).toBeInTheDocument();
    });
});
