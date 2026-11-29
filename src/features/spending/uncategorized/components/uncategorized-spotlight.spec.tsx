import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { problem, sessionIdentity } from '../../../../../test/fixtures/auth';
import { closedState } from '../../../../../test/fixtures/onboarding';
import { CANONICAL_MONTH, canonicalSummary, emptySummary } from '../../../../../test/fixtures/spending';
import { server } from '../../../../../test/msw/server';
import { renderRouterAt } from '../../../../../test/router';
import type { MonthlySummary } from '../../types';
import { currentMonth } from '../../transactions/lib/month-navigation';

const PATH: string = `/spending?month=${CANONICAL_MONTH}`;
const CARD_NAME: RegExp = /^2 transações sem categoria · R\$\s800,00$/;

function installSummary(summary: MonthlySummary = canonicalSummary()): string[] {
    const months: string[] = [];
    server.use(
        http.get('*/spending/summary', ({ request }) => {
            months.push(new URL(request.url).searchParams.get('month') ?? '');
            return HttpResponse.json(summary);
        })
    );
    return months;
}

function trackGroupRequests(): string[] {
    const calls: string[] = [];
    server.use(
        http.get('*/spending/transactions/uncategorized-groups', () => {
            calls.push('groups');
            return HttpResponse.json({ month: CANONICAL_MONTH, direction: 'out', count: 0, groups: [] });
        })
    );
    return calls;
}

describe('destaque do sem categoria no resumo', () => {
    it('com pendências mostra quantas, o valor e "Categorizar agora"', async () => {
        installSummary();
        renderRouterAt(PATH, { signedIn: true });

        const card: HTMLElement = await screen.findByRole('region', { name: CARD_NAME });
        expect(within(card).getByText('Uma escolha vale para todas as transações iguais.')).toBeInTheDocument();
        expect(within(card).getByRole('button', { name: 'Categorizar agora' })).toBeInTheDocument();
    });

    it('com zero vira "Tudo categorizado neste mês"', async () => {
        installSummary(canonicalSummary({ uncategorizedCount: 0, uncategorizedMinor: 0 }));
        renderRouterAt(PATH, { signedIn: true });

        expect(await screen.findByText('Tudo categorizado neste mês')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Categorizar agora' })).toBeNull();
    });

    it('com dados de exemplo ativos não aparece', async () => {
        installSummary();
        server.use(http.get('*/onboarding', () => HttpResponse.json(closedState({ sample: { active: true, available: true } }))));
        renderRouterAt(PATH, { signedIn: true });

        await screen.findByText('Para onde foi o dinheiro');
        expect(screen.queryByRole('region', { name: CARD_NAME })).toBeNull();
        expect(screen.queryByText('Tudo categorizado neste mês')).toBeNull();
    });

    it('sem a rota de grupos na API (404), "Categorizar agora" leva às transações sem categoria', async () => {
        installSummary();
        server.use(
            http.get('*/spending/transactions/uncategorized-groups', () => HttpResponse.json(problem('about:blank', 404), { status: 404 }))
        );
        renderRouterAt(PATH, { signedIn: true });

        const card: HTMLElement = await screen.findByRole('region', { name: CARD_NAME });
        const link: HTMLElement = await within(card).findByRole('link', { name: 'Categorizar agora' });
        expect(link).toHaveAttribute('href', `/spending/transactions?month=${CANONICAL_MONTH}&uncategorized=true`);
    });

    it('quem só vê a conta vai às transações, sem pedir os grupos', async () => {
        installSummary();
        const calls: string[] = trackGroupRequests();
        renderRouterAt(PATH, { signedIn: true });
        server.use(http.get('*/auth/me', () => HttpResponse.json(sessionIdentity({ role: 'viewer' }))));

        const card: HTMLElement = await screen.findByRole('region', { name: CARD_NAME });
        expect(await within(card).findByRole('link', { name: 'Categorizar agora' })).toBeInTheDocument();
        expect(calls).toEqual([]);
    });
});

describe('destaque do sem categoria no painel', () => {
    it('mostra o cartão do mês corrente quando Gastos está ligado', async () => {
        const months: string[] = installSummary(canonicalSummary({ month: currentMonth() }));
        renderRouterAt('/', { signedIn: true });

        expect(await screen.findByRole('region', { name: CARD_NAME })).toBeInTheDocument();
        expect(months).toContain(currentMonth());
    });

    it('não pede o resumo quando Gastos está desligado', async () => {
        const months: string[] = installSummary();
        renderRouterAt('/', { signedIn: true });
        server.use(http.get('*/auth/me', () => HttpResponse.json(sessionIdentity({ modules: { portfolio: true, spending: false } }))));

        expect(await screen.findByRole('main')).toBeInTheDocument();
        await waitFor(() => {
            expect(screen.queryByRole('region', { name: CARD_NAME })).toBeNull();
        });
        expect(months).toEqual([]);
    });

    it('um mês sem gastos ainda não mostra nada', async () => {
        installSummary(emptySummary(currentMonth()));
        renderRouterAt('/', { signedIn: true });

        expect(await screen.findByRole('main')).toBeInTheDocument();
        await waitFor(() => {
            expect(screen.queryByText('Tudo categorizado neste mês')).toBeNull();
        });
        expect(screen.queryByRole('button', { name: 'Categorizar agora' })).toBeNull();
    });
});
