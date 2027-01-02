import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { http, HttpResponse } from 'msw';
import { sessionIdentity } from '../../../test/fixtures/auth';
import { NUBANK_LOGO_URL, accountView, categoryId, emptySummary, importCreated } from '../../../test/fixtures/spending';
import { statementFile, stubNodeMultipart } from '../../../test/helpers/node-multipart';
import { signedInHandlers } from '../../../test/msw/handlers/auth.handlers';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';
import type { MonthlySummary, SurplusEntry } from '@/features/spending/types';

function decemberSurplusSummary(): MonthlySummary {
    const entries: SurplusEntry[] = [
        {
            transactionId: 'tx-salary',
            accountId: 'acc-nubank',
            categoryId: categoryId('income'),
            date: '2026-12-05',
            description: 'Salário',
            kind: 'income',
            amountMinor: 780000,
            countedMinor: 780000,
            cardIssue: null,
            refundOfId: null
        },
        ...Array.from({ length: 73 }, (_unused: unknown, index: number): SurplusEntry => ({
            transactionId: `tx-gasto-${String(index + 1)}`,
            accountId: 'acc-nubank',
            categoryId: categoryId('groceries'),
            date: '2026-12-10',
            description: `Mercado ${String(index + 1)}`,
            kind: 'expense',
            amountMinor: -9931,
            countedMinor: -9931,
            cardIssue: null,
            refundOfId: null
        }))
    ];
    return emptySummary('2026-12', {
        hasData: true,
        isPartial: false,
        income: { minor: 780000, mode: 'transactions', fromTransactionsMinor: 780000 },
        expensesMinor: 725000,
        savedMinor: 55000,
        surplus: {
            status: 'certain',
            reasons: [],
            incomeMinor: 780000,
            expensesMinor: 725000,
            savedMinor: 55000,
            undetailedCardMinor: 0,
            unverifiedInflowMinor: 0,
            coverage: { confirmed: false, revision: null, complete: true, incompleteAccountIds: [] },
            entries
        }
    });
}

describe('tela nova da Vera (E5)', () => {
    beforeEach(async () => {
        await stubNodeMultipart();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('com /auth/me sem o campo newVeraEnabled, abre a tela antiga sem diferença', async () => {
        const legacyIdentity: Record<string, unknown> = { ...sessionIdentity() };
        delete legacyIdentity['newVeraEnabled'];
        server.use(...signedInHandlers());
        server.use(http.get('*/auth/me', () => HttpResponse.json(legacyIdentity)));

        const router: AnyRouter = renderRouterAt('/');

        expect(await screen.findByRole('heading', { name: 'Visão geral', level: 1 })).toBeInTheDocument();
        expect(router.state.location.pathname).toBe('/net-worth');
        expect(screen.queryByRole('heading', { name: 'Quanto posso economizar este mês?' })).not.toBeInTheDocument();
    });

    it('com newVeraEnabled desligado, mantém a tela antiga intacta', async () => {
        server.use(...signedInHandlers());
        server.use(http.get('*/auth/me', () => HttpResponse.json(sessionIdentity({ newVeraEnabled: false }))));

        const router: AnyRouter = renderRouterAt('/');

        expect(await screen.findByRole('heading', { name: 'Visão geral', level: 1 })).toBeInTheDocument();
        expect(router.state.location.pathname).toBe('/net-worth');
    });

    it('com newVeraEnabled ligado, abre a tela nova, chega à sobra de dezembro e abre Conta', async () => {
        let imported: boolean = false;
        server.use(...signedInHandlers());
        server.use(
            http.get('*/auth/me', () => HttpResponse.json(sessionIdentity({ name: 'Marina Silva', newVeraEnabled: true }))),
            http.get('*/spending/accounts', () =>
                HttpResponse.json({
                    accounts: [
                        accountView({
                            id: 'acc-nubank',
                            name: 'Nubank Conta',
                            institutionName: 'Nubank',
                            institutionLogoUrl: NUBANK_LOGO_URL
                        })
                    ]
                })
            ),
            http.get('*/spending/summary', () => HttpResponse.json(imported ? decemberSurplusSummary() : emptySummary('2026-12'))),
            http.post('*/spending/imports', () => {
                imported = true;
                return HttpResponse.json(
                    importCreated({
                        id: 'imp-dec',
                        accountId: 'acc-nubank',
                        accountName: 'Nubank Conta',
                        inserted: 74,
                        periodEnd: '2026-12-31',
                        similar: []
                    }),
                    { status: 201 }
                );
            })
        );
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = renderRouterAt('/');

        expect(await screen.findByRole('heading', { name: 'Por onde você quer começar, Marina?', level: 1 })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Quanto posso economizar este mês?' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Onde invisto agora?' })).toBeInTheDocument();
        expect(screen.getByText('Em breve.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Enviar extrato OFX ou CSV/i })).toBeInTheDocument();
        expect(screen.queryByRole('navigation', { name: 'Navegação principal' })).not.toBeInTheDocument();

        const fileInput: HTMLInputElement = screen.getByLabelText('Escolher arquivo de extrato em OFX ou CSV');
        await user.upload(fileInput, statementFile('OFXHEADER:100', 'extrato-dezembro-2026.ofx'));

        expect(await screen.findByRole('heading', { name: 'Dezembro de 2026', level: 1 })).toBeInTheDocument();
        expect(screen.getByText(/550,00/)).toBeInTheDocument();
        expect(screen.getByText('sobraram em dezembro.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Entrou/ })).toHaveTextContent(/7\.800,00/);
        expect(screen.getByRole('button', { name: /Saiu em 73 gastos/ })).toHaveTextContent(/7\.250,00/);

        await user.click(screen.getByRole('link', { name: 'Conta de Marina' }));
        await waitFor(() => {
            expect(router.state.location.pathname).toMatch(/^\/settings/);
        });
        expect(await screen.findByRole('link', { name: 'Voltar para a Vera' })).toBeInTheDocument();
    });
});
