import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { PluggyConnectOptions } from '@/shared/lib/pluggy-connect';
import { connectionView } from '../../../../../test/fixtures/spending';
import { server } from '../../../../../test/msw/server';
import { renderWithProviders } from '../../../../../test/render';
import { PluggyConnectButton } from './pluggy-connect-button';

const widget: { readonly opened: PluggyConnectOptions[] } = vi.hoisted(() => ({ opened: [] as PluggyConnectOptions[] }));

vi.mock('@/shared/lib/pluggy-connect', () => ({
    openPluggyConnect: vi.fn((options: PluggyConnectOptions) => {
        widget.opened.push(options);
        return Promise.resolve({ close: (): Promise<void> => Promise.resolve() });
    })
}));

function problem(type: string, status: number): Response {
    return HttpResponse.json({ type, title: 'x', status, detail: 'x', requestId: null }, { status });
}

function tokenOk(): void {
    server.use(
        http.post('*/spending/connections/connect-token', () =>
            HttpResponse.json({ accessToken: 'token-1', connectorId: 17, expiresAt: '2026-11-28T12:30:00.000Z', webhookEnabled: false })
        )
    );
}

beforeEach(() => {
    widget.opened.length = 0;
});

describe('PluggyConnectButton', () => {
    it('sem credencial válida, avisa e não abre o widget', async () => {
        server.use(http.post('*/spending/connections/connect-token', () => problem('connections.credentials_missing', 422)));
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<PluggyConnectButton disabled={false} onConnected={vi.fn()} />);

        await user.click(screen.getByRole('button', { name: 'Conectar banco (Open Finance)' }));

        expect(await screen.findByText('Cadastre primeiro a credencial da sincronização automática.')).toBeInTheDocument();
        expect(widget.opened).toHaveLength(0);
        expect(screen.getByRole('button', { name: 'Abrir de novo' })).toBeEnabled();
    });

    it('item que a Pluggy não acha não avança a conversa', async () => {
        tokenOk();
        const connection: ReturnType<typeof connectionView> = connectionView();
        server.use(
            http.post('*/spending/connections/connect-result', () =>
                HttpResponse.json({ results: [{ itemIdHint: connection.itemIdHint, outcome: 'not_found', connection: null }] })
            )
        );
        const onConnected: () => void = vi.fn();
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<PluggyConnectButton disabled={false} onConnected={onConnected} />);

        await user.click(screen.getByRole('button', { name: 'Conectar banco (Open Finance)' }));
        await waitFor(() => {
            expect(widget.opened).toHaveLength(1);
        });
        expect(screen.getByText('Na janela aberta, entre com a conta que você criou para conectar seus bancos.')).toBeInTheDocument();
        act(() => {
            widget.opened[0]?.onSuccess('item-1');
        });

        expect(await screen.findByText(/Banco não encontrado/)).toBeInTheDocument();
        expect(onConnected).not.toHaveBeenCalled();
    });

    it('a Pluggy fora do ar no registro mostra o erro traduzido', async () => {
        tokenOk();
        server.use(http.post('*/spending/connections/connect-result', () => problem('connections.provider_unavailable', 502)));
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<PluggyConnectButton disabled={false} onConnected={vi.fn()} />);

        await user.click(screen.getByRole('button', { name: 'Conectar banco (Open Finance)' }));
        await waitFor(() => {
            expect(widget.opened).toHaveLength(1);
        });
        act(() => {
            widget.opened[0]?.onSuccess('item-1');
        });

        expect(await screen.findByRole('alert')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Abrir de novo' })).toBeEnabled();
    });
});
