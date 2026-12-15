import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { portfolioSettings } from '../../../test/fixtures/portfolio';
import { installTargetsApi, type TargetsApi } from '../../../test/helpers/targets-api';
import { renderRouterAt } from '../../../test/router';

const HOLDER: string = '3f1c2b9e-8a7d-4e6f-9b0a-1c2d3e4f5a6b';

interface Opened {
    readonly api: TargetsApi;
    readonly user: UserEvent;
    readonly dialog: HTMLElement;
}

async function openTargets(): Promise<Opened> {
    const api: TargetsApi = installTargetsApi();
    const user: UserEvent = userEvent.setup();
    renderRouterAt('/net-worth', { signedIn: true });
    const block: HTMLElement = await screen.findByRole('region', { name: 'Sua carteira × meta' });
    await user.click(await within(block).findByRole('button', { name: 'Ajustar metas' }));
    const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Ajustar metas' });
    await within(dialog).findByRole('list', { name: 'Metas por classe' });
    return { api, user, dialog };
}

function save(dialog: HTMLElement): HTMLElement {
    return within(dialog).getByRole('button', { name: 'Salvar metas' });
}

describe('ajustar metas', () => {
    it('mostra as classes na ordem das barras, com a fatia de hoje, e o salvar só depois de mudar', async () => {
        const { dialog } = await openTargets();

        const rows: HTMLElement[] = within(within(dialog).getByRole('list', { name: 'Metas por classe' })).getAllByRole('listitem');
        expect(rows).toHaveLength(8);
        expect(rows[0]).toHaveTextContent(/^Criptohoje 11,7% · R\$/);
        expect(within(dialog).getByRole('status')).toHaveTextContent('Total: 100%');
        expect(save(dialog)).toBeDisabled();
        expect(within(dialog).getByRole('textbox', { name: 'Meta de Cripto' })).toHaveFocus();
    });

    it('só salva com 100% e grava em bps', async () => {
        const { api, user, dialog } = await openTargets();

        await user.click(within(dialog).getByRole('button', { name: 'Aumentar Cripto' }));
        expect(within(dialog).getByRole('status')).toHaveTextContent('Total: 101% (tire 1 pp)');
        expect(save(dialog)).toBeDisabled();
        await user.click(within(dialog).getByRole('button', { name: 'Diminuir REITs' }));
        expect(within(dialog).getByRole('status')).toHaveTextContent('Total: 100%');
        await user.click(save(dialog));

        await waitFor(() => {
            expect(api.requests).toHaveLength(1);
        });
        expect(api.requests[0]?.path).toBe('/allocation/targets/classes');
        expect(api.current().find((item) => item.id === 'class-cripto')?.targetBps).toBe(600);
        expect(await screen.findByText('Metas salvas')).toBeInTheDocument();
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('restaurar a meta moderada só preenche e cancelar não chama a API', async () => {
        const { api, user, dialog } = await openTargets();
        const crypto: HTMLElement = within(dialog).getByRole('textbox', { name: 'Meta de Cripto' });

        await user.clear(crypto);
        await user.type(crypto, '9');
        await user.click(within(dialog).getByRole('button', { name: 'Restaurar meta moderada' }));
        expect(crypto).toHaveValue('5');
        await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(api.requests).toEqual([]);
    });

    it('/portfolio/targets leva à Visão geral com o titular e abre Ajustar metas', async () => {
        installTargetsApi();
        const router: AnyRouter = renderRouterAt(`/portfolio/targets?holder=${HOLDER}`, { signedIn: true });

        expect(await screen.findByRole('list', { name: 'Metas por classe' })).toBeInTheDocument();
        expect(router.state.location.pathname).toBe('/net-worth');
        expect(router.state.location.search).toMatchObject({ holder: HOLDER });
    });
});

describe('meta sugerida no começo (hill climb #533)', () => {
    it('a Visão geral mostra a meta como sugerida, sem desvio em destaque e sem Aportar', async () => {
        installTargetsApi({ settings: portfolioSettings({ targetsDefined: false }) });
        renderRouterAt('/net-worth', { signedIn: true });

        const block: HTMLElement = await screen.findByRole('region', { name: 'Sua carteira × meta sugerida' });

        expect(await within(block).findByText(/^Meta sugerida \(moderada\), preenchida no começo/)).toBeInTheDocument();
        expect(within(block).queryByText(/Maior desvio/)).not.toBeInTheDocument();
        expect(within(block).getByRole('button', { name: 'Definir a meta da carteira' })).toBeInTheDocument();
        expect(within(block).queryByRole('button', { name: 'Aportar' })).not.toBeInTheDocument();
    });

    it('o editor deixa salvar a sugestão como está, e a carteira passa a ter a meta da pessoa', async () => {
        const api: TargetsApi = installTargetsApi({ settings: portfolioSettings({ targetsDefined: false }) });
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/net-worth', { signedIn: true });
        const block: HTMLElement = await screen.findByRole('region', { name: 'Sua carteira × meta sugerida' });

        await user.click(await within(block).findByRole('button', { name: 'Definir a meta da carteira' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Definir a meta da carteira' });
        await within(dialog).findByRole('list', { name: 'Metas por classe' });
        expect(within(dialog).getByText(/Já vem com uma sugestão de perfil moderado/)).toBeInTheDocument();
        await user.click(save(dialog));

        await waitFor(() => {
            expect(api.requests).toHaveLength(1);
        });
        expect(await screen.findByRole('region', { name: 'Sua carteira × meta' })).toBeInTheDocument();
        expect(await screen.findByRole('button', { name: 'Aportar' })).toBeInTheDocument();
    });

    it('/portfolio/targets abre o editor já preenchido, como na saída do "Definir agora"', async () => {
        installTargetsApi({ settings: portfolioSettings({ targetsDefined: false }) });
        renderRouterAt('/portfolio/targets', { signedIn: true });

        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Definir a meta da carteira' });
        expect(await within(dialog).findByRole('list', { name: 'Metas por classe' })).toBeInTheDocument();
        expect(within(dialog).getByRole('status')).toHaveTextContent('Total: 100%');
        expect(save(dialog)).toBeEnabled();
    });
});
