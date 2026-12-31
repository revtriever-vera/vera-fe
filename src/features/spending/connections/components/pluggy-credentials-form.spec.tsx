import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '../../../../../test/msw/server';
import { renderWithProviders } from '../../../../../test/render';
import { PluggyCredentialsForm } from './pluggy-credentials-form';

const session: { role: string } = vi.hoisted(() => ({ role: 'owner' }));

vi.mock('@/app/providers/session-provider', () => ({
    useSession: () => ({ user: { role: session.role, companyId: 'company-1' } })
}));

const CLIENT_ID: string = '3f9a1c2e-1b2c-4d5e-8f90-123456789abc';

async function fill(user: UserEvent, clientId: string, secret: string): Promise<void> {
    await user.type(screen.getByLabelText('Client ID'), clientId);
    if (secret !== '') {
        await user.type(screen.getByLabelText('Client Secret'), secret);
    }
    await user.click(screen.getByRole('button', { name: 'Salvar com segurança' }));
}

describe('PluggyCredentialsForm', () => {
    it('quem não é dono vê o aviso no lugar dos campos', () => {
        session.role = 'editor';
        renderWithProviders(<PluggyCredentialsForm disabled={false} onSaved={vi.fn()} />);

        expect(screen.getByText('Só o dono da conta cadastra e troca as credenciais da sincronização automática.')).toBeInTheDocument();
        expect(screen.queryByLabelText('Client Secret')).not.toBeInTheDocument();
        session.role = 'owner';
    });

    it('valida o formato antes de enviar', async () => {
        const onSaved: () => void = vi.fn();
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<PluggyCredentialsForm disabled={false} onSaved={onSaved} />);

        await fill(user, 'nao-e-um-id', '');

        expect(await screen.findByText('O Client ID é um código no formato 3f9a1c2e-…')).toBeInTheDocument();
        expect(screen.getByText('Informe o Client Secret.')).toBeInTheDocument();
        expect(onSaved).not.toHaveBeenCalled();
    });

    it('a Pluggy fora do ar mostra o aviso e limpa o Client Secret', async () => {
        server.use(
            http.put('*/spending/connections/credentials', () =>
                HttpResponse.json(
                    { type: 'connections.provider_unavailable', title: 'x', status: 502, detail: 'x', requestId: null },
                    { status: 502 }
                )
            )
        );
        const onSaved: () => void = vi.fn();
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<PluggyCredentialsForm disabled={false} onSaved={onSaved} />);

        await fill(user, CLIENT_ID, 'mock-secret-1x2345');

        expect(await screen.findByText('O serviço de sincronização não respondeu')).toBeInTheDocument();
        expect(screen.getByLabelText('Client Secret')).toHaveValue('');
        expect(onSaved).not.toHaveBeenCalled();
    });

    it('outro erro vira a mensagem traduzida de gastos', async () => {
        server.use(
            http.put('*/spending/connections/credentials', () =>
                HttpResponse.json({ type: 'core.internal', title: 'x', status: 500, detail: 'x', requestId: 'r-1' }, { status: 500 })
            )
        );
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<PluggyCredentialsForm disabled={false} onSaved={vi.fn()} />);

        await fill(user, CLIENT_ID, 'mock-secret-1x2345');

        expect(await screen.findByRole('alert')).toBeInTheDocument();
    });
});
