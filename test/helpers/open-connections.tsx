import { vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { CLIENT_ID, installConnectionsApi, type ConnectionsApi, type ConnectionsApiOptions } from './connections-api';
import { renderRouterAt } from '../router';

export interface OpenedConnections {
    readonly user: UserEvent;
    readonly api: ConnectionsApi;
}

export async function openConnectionsPage(options: ConnectionsApiOptions = {}, fakeTimers: boolean = false): Promise<OpenedConnections> {
    const api: ConnectionsApi = installConnectionsApi(options);
    const user: UserEvent = userEvent.setup(fakeTimers ? { advanceTimers: vi.advanceTimersByTime.bind(vi) } : {});
    renderRouterAt('/settings/banks', { signedIn: true });
    await screen.findByRole('region', { name: 'Suas credenciais' });
    return { user, api };
}

export async function fillConnectionsForm(user: UserEvent, secret: string): Promise<void> {
    await user.type(screen.getByLabelText('Client ID'), CLIENT_ID);
    await user.type(screen.getByLabelText('Client Secret'), secret);
}

export async function submitConnectionsForm(user: UserEvent, name: string = 'Testar e conectar'): Promise<void> {
    await user.click(screen.getByRole('button', { name }));
}
