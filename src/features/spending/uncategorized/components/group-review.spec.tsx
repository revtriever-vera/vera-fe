import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { problem } from '../../../../../test/fixtures/auth';
import {
    CANONICAL_MONTH,
    canonicalSummary,
    categorizeGroupResult,
    uncategorizedGroup,
    uncategorizedGroups
} from '../../../../../test/fixtures/spending';
import { server } from '../../../../../test/msw/server';
import { renderRouterAt } from '../../../../../test/router';
import type { UncategorizedGroup } from '../../types';

const PATH: string = `/spending?month=${CANONICAL_MONTH}`;
const UBER: UncategorizedGroup = uncategorizedGroup();
const IFOOD: UncategorizedGroup = uncategorizedGroup({ key: 'IFOOD', label: 'IFOOD *RESTAURANTE', count: 3, totalMinor: -9000 });

interface GroupsApi {
    readonly posts: unknown[];
    readonly deletes: string[];
    readonly groupMonths: string[];
}

function installGroups(initial: readonly UncategorizedGroup[] = [UBER]): GroupsApi {
    const api: GroupsApi = { posts: [], deletes: [], groupMonths: [] };
    let remaining: readonly UncategorizedGroup[] = initial;
    const total = (): number => remaining.reduce((sum: number, group: UncategorizedGroup): number => sum + group.count, 0);
    server.use(
        http.get('*/spending/summary', () =>
            HttpResponse.json(canonicalSummary({ uncategorizedCount: total(), uncategorizedMinor: 24830 }))
        ),
        http.get('*/spending/transactions/uncategorized-count', () => HttpResponse.json({ count: total() })),
        http.get('*/spending/transactions/uncategorized-groups', ({ request }) => {
            api.groupMonths.push(new URL(request.url).searchParams.get('month') ?? '');
            return HttpResponse.json(uncategorizedGroups(remaining));
        }),
        http.post('*/spending/transactions/uncategorized-groups/categorize', async ({ request }) => {
            api.posts.push(await request.json());
            remaining = remaining.slice(1);
            return HttpResponse.json(categorizeGroupResult());
        }),
        http.delete('*/spending/rules/:id', ({ params }) => {
            api.deletes.push(String(params['id']));
            remaining = initial;
            return HttpResponse.json({ recategorized: 12 });
        })
    );
    return api;
}

async function openReview(user: UserEvent): Promise<HTMLElement> {
    renderRouterAt(PATH, { signedIn: true });
    const card: HTMLElement = await screen.findByRole('region', { name: /transações? sem categoria ·/ });
    await user.click(within(card).getByRole('button', { name: 'Categorizar agora' }));
    return screen.findByRole('dialog', { name: 'Categorizar por grupo' });
}

async function pick(user: UserEvent, dialog: HTMLElement, label: string, option: RegExp): Promise<void> {
    await user.click(await within(dialog).findByRole('button', { name: `Categoria de ${label}` }));
    await user.click(await screen.findByRole('option', { name: option }));
}

describe('revisão por grupo', () => {
    it('uma escolha categoriza o grupo inteiro, avisa e baixa o contador do menu', async () => {
        const api: GroupsApi = installGroups();
        const user: UserEvent = userEvent.setup();

        renderRouterAt(PATH, { signedIn: true });
        expect(await screen.findByRole('heading', { name: /^12 transações sem categoria · R\$\s248,30$/ })).toBeInTheDocument();
        const nav: HTMLElement = screen.getByRole('navigation', { name: 'Navegação principal' });
        expect(await within(nav).findByRole('link', { name: /12 transações sem categoria/ })).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Categorizar agora' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'Categorizar por grupo' });
        expect(await within(dialog).findByRole('heading', { name: 'UBER* TRIP' })).toBeInTheDocument();
        expect(within(dialog).getByText('12 transações · R$ 248,30')).toBeInTheDocument();
        expect(within(dialog).getByText('Faltam 12 transações')).toBeInTheDocument();

        await pick(user, dialog, 'UBER* TRIP', /Transporte/);

        expect(await within(dialog).findByText('UBER* TRIP: 12 transações categorizadas.')).toBeInTheDocument();
        expect(api.posts).toEqual([{ scope: 'description', key: 'UBER TRIP', direction: 'out', categoryId: 'cat-transport' }]);
        expect(api.groupMonths[0]).toBe(CANONICAL_MONTH);
        expect(await within(dialog).findByText('Tudo categorizado neste mês')).toBeInTheDocument();
        expect(within(dialog).getByRole('button', { name: 'Ver o resumo' })).toHaveFocus();
        await waitFor(() => {
            expect(within(nav).queryByRole('link', { name: /sem categoria/ })).toBeNull();
        });

        await user.click(within(dialog).getByRole('button', { name: 'Ver o resumo' }));
        await waitFor(() => {
            expect(screen.queryByRole('dialog')).toBeNull();
        });
        expect(screen.getByText('Tudo categorizado neste mês')).toBeInTheDocument();
    });

    it('"Desfazer" apaga a regra nova e o grupo volta para a fila', async () => {
        const api: GroupsApi = installGroups();
        const user: UserEvent = userEvent.setup();
        const dialog: HTMLElement = await openReview(user);

        await pick(user, dialog, 'UBER* TRIP', /Transporte/);
        const undo: HTMLElement = await within(dialog).findByRole('button', { name: 'Desfazer' });
        await waitFor(() => {
            expect(undo).toBeEnabled();
        });
        await user.click(undo);

        expect(await within(dialog).findByText('Desfeito. UBER* TRIP voltou para sem categoria.')).toBeInTheDocument();
        expect(api.deletes).toEqual(['rule-uber']);
        expect(await within(dialog).findByRole('heading', { name: 'UBER* TRIP' })).toBeInTheDocument();
        expect(within(dialog).queryByRole('button', { name: 'Desfazer' })).toBeNull();
    });

    it('sem "Desfazer" quando a escolha só atualizou uma regra que já existia', async () => {
        installGroups();
        server.use(
            http.post('*/spending/transactions/uncategorized-groups/categorize', () =>
                HttpResponse.json(categorizeGroupResult({ updatedAt: '2026-11-28T12:00:00.000Z' }))
            )
        );
        const user: UserEvent = userEvent.setup();
        const dialog: HTMLElement = await openReview(user);

        await pick(user, dialog, 'UBER* TRIP', /Transporte/);

        expect(await within(dialog).findByText('UBER* TRIP: 12 transações categorizadas.')).toBeInTheDocument();
        expect(within(dialog).queryByRole('button', { name: 'Desfazer' })).toBeNull();
    });

    it('"Pular" passa ao próximo grupo e, no fim, oferece rever os pulados', async () => {
        installGroups([UBER, IFOOD]);
        const user: UserEvent = userEvent.setup();
        const dialog: HTMLElement = await openReview(user);

        await within(dialog).findByRole('heading', { name: 'UBER* TRIP' });
        await user.click(within(dialog).getByRole('button', { name: 'Pular' }));
        expect(within(dialog).getByRole('heading', { name: 'IFOOD *RESTAURANTE' })).toBeInTheDocument();
        await user.click(within(dialog).getByRole('button', { name: 'Pular' }));
        expect(within(dialog).getByText('Você pulou 2 grupos.')).toBeInTheDocument();
        expect(within(dialog).getByRole('button', { name: 'Rever os pulados' })).toHaveFocus();

        await user.click(within(dialog).getByRole('button', { name: 'Rever os pulados' }));
        expect(within(dialog).getByRole('heading', { name: 'UBER* TRIP' })).toBeInTheDocument();
    });

    it('uma categoria de renda no grupo de saída mostra o erro e mantém o grupo', async () => {
        installGroups();
        server.use(
            http.post('*/spending/transactions/uncategorized-groups/categorize', () =>
                HttpResponse.json(problem('transactions.category_kind_mismatch', 422), { status: 422 })
            )
        );
        const user: UserEvent = userEvent.setup();
        const dialog: HTMLElement = await openReview(user);

        await pick(user, dialog, 'UBER* TRIP', /Transporte/);

        expect(await screen.findByText('Essa categoria não vale para esse tipo de transação.')).toBeInTheDocument();
        expect(within(dialog).getByRole('heading', { name: 'UBER* TRIP' })).toBeInTheDocument();
    });

    it('a falha ao carregar os grupos mostra o erro e tenta de novo', async () => {
        installGroups();
        const state: { failing: boolean } = { failing: true };
        server.use(
            http.get('*/spending/transactions/uncategorized-groups', () =>
                state.failing
                    ? HttpResponse.json(problem('internal', 500), { status: 500 })
                    : HttpResponse.json(uncategorizedGroups([UBER]))
            )
        );
        const user: UserEvent = userEvent.setup();
        const dialog: HTMLElement = await openReview(user);

        expect(await within(dialog).findByText('Não foi possível carregar os grupos.')).toBeInTheDocument();
        state.failing = false;
        await user.click(within(dialog).getByRole('button', { name: 'Tentar de novo' }));
        expect(await within(dialog).findByRole('heading', { name: 'UBER* TRIP' })).toBeInTheDocument();
    });
});
