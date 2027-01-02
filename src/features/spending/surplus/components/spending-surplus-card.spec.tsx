import { useRef, useState, type ReactElement, type RefObject } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import {
    NUBANK_LOGO_URL,
    accountView,
    categoryId,
    defaultCategories,
    emptySummary,
    genericCsvPreview,
    importCreated
} from '../../../../../test/fixtures/spending';
import { readImportForm, type ImportRequestForm } from '../../../../../test/helpers/import-request';
import { statementFile, stubNodeMultipart } from '../../../../../test/helpers/node-multipart';
import { server } from '../../../../../test/msw/server';
import { renderWithProviders } from '../../../../../test/render';
import type { AccountView, MonthlySummary, MonthlySurplus, SurplusEntry } from '../../types';
import { useSurplusSummary } from '../api/use-surplus-summary.query';
import { useSurplusUpload, type SurplusUploadController } from '../lib/use-surplus-upload';
import { SpendingSurplusCard } from './spending-surplus-card';

function decemberEntries(): SurplusEntry[] {
    const expenses: SurplusEntry[] = Array.from({ length: 73 }, (_unused: unknown, index: number): SurplusEntry => ({
        transactionId: `tx-exp-${String(index + 1)}`,
        accountId: 'acc-nubank',
        categoryId: categoryId('groceries'),
        date: '2026-12-12',
        description: `Compra ${String(index + 1)}`,
        kind: 'expense',
        amountMinor: index === 0 ? -125000 : -8333,
        countedMinor: index === 0 ? -125000 : -8333,
        cardIssue: null,
        refundOfId: null
    }));
    return [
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
        ...expenses
    ];
}

function decemberSummary(surplusOverrides: Partial<MonthlySurplus> = {}): MonthlySummary {
    const surplus: MonthlySurplus = {
        status: 'certain',
        reasons: [],
        incomeMinor: 780000,
        expensesMinor: 725000,
        savedMinor: 55000,
        undetailedCardMinor: 0,
        unverifiedInflowMinor: 0,
        coverage: { confirmed: false, revision: null, complete: true, incompleteAccountIds: [] },
        entries: decemberEntries(),
        ...surplusOverrides
    };
    return emptySummary('2026-12', {
        hasData: true,
        isPartial: false,
        income: { minor: 780000, mode: 'transactions', fromTransactionsMinor: 780000 },
        expensesMinor: 725000,
        savedMinor: 55000,
        surplus
    });
}

function CardHarness({ accounts = [] }: { readonly accounts?: readonly AccountView[] }): ReactElement {
    const [month, setMonth] = useState<string | undefined>(undefined);
    const summaryQuery: UseQueryResult<MonthlySummary> = useSurplusSummary(month);
    const inputRef: RefObject<HTMLInputElement | null> = useRef<HTMLInputElement | null>(null);
    const upload: SurplusUploadController = useSurplusUpload({
        accounts,
        onMonthImported: setMonth,
        onImportUndone: (): void => {
            setMonth(undefined);
        }
    });
    return (
        <SpendingSurplusCard
            summary={summaryQuery.data}
            isPending={summaryQuery.isPending}
            isError={summaryQuery.isError}
            onRetryLoad={(): void => {
                void summaryQuery.refetch();
            }}
            accounts={accounts}
            categories={defaultCategories().categories}
            canEdit
            upload={upload}
            fileInputRef={inputRef}
        />
    );
}

describe('SpendingSurplusCard', () => {
    beforeEach(async () => {
        await stubNodeMultipart();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('envia OFX do vazio até a sobra de R$ 550,00, mostra conta oficial e desfaz', async () => {
        let imported: boolean = false;
        const nubank: AccountView = accountView({
            id: 'acc-nubank',
            name: 'Nubank Conta',
            institutionName: 'Nubank',
            institutionLogoUrl: NUBANK_LOGO_URL
        });
        server.use(
            http.get('*/spending/summary', () => HttpResponse.json(imported ? decemberSummary() : emptySummary('2026-12'))),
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
            }),
            http.delete('*/spending/imports/:id', () => {
                imported = false;
                return HttpResponse.json({ removed: 74, restored: 0, skipped: [] });
            })
        );
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<CardHarness accounts={[nubank]} />);

        expect(await screen.findByRole('button', { name: 'Enviar extrato' })).toBeInTheDocument();
        const input: HTMLInputElement = screen.getByLabelText('Escolher arquivo de extrato em OFX ou CSV');
        await user.upload(input, statementFile('OFXHEADER:100', 'extrato-dezembro-2026.ofx'));

        expect(await screen.findByText(/550,00/)).toBeInTheDocument();
        expect(screen.getByText('sobraram em dezembro.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Enviar outro extrato' })).not.toBeInTheDocument();
        expect(screen.getByRole('status')).toHaveTextContent('Extrato lido em Nubank Conta: 74 lançamentos novos.');
        expect(screen.getByAltText('Logo de Nubank')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: /Saiu em 73 gastos/ }));
        const dialog: HTMLElement = await screen.findByRole('dialog');
        expect(within(dialog).getByText('Compra 1')).toBeInTheDocument();
        expect(within(dialog).queryByText('Salário')).not.toBeInTheDocument();
        expect(within(dialog).getAllByText('Nubank Conta')).toHaveLength(1);
        expect(within(dialog).getByAltText('Logo de Nubank')).toBeInTheDocument();
        await user.click(within(dialog).getByRole('button', { name: 'Fechar' }));

        await user.click(screen.getByRole('button', { name: 'Desfazer' }));
        expect(await screen.findByRole('status')).toHaveTextContent('Envio desfeito: 74 lançamentos removidos.');
        expect(await screen.findByRole('button', { name: 'Enviar extrato' })).toBeInTheDocument();
    });

    it('mostra estado parcial com motivos traduzidos, motivo desconhecido seguro e confirma cobertura com desfazer', async () => {
        let complete: boolean = false;
        server.use(
            http.get('*/spending/summary', () =>
                HttpResponse.json(
                    decemberSummary({
                        status: complete ? 'certain' : 'partial',
                        reasons: complete
                            ? []
                            : ([
                                  'incomplete_month',
                                  'missing_card_statement',
                                  'future_unknown_reason'
                              ] as unknown as MonthlySurplus['reasons']),
                        undetailedCardMinor: 120000,
                        coverage: { confirmed: complete, revision: complete ? 'rev-2' : null, complete, incompleteAccountIds: [] }
                    })
                )
            ),
            http.put('*/spending/summary/coverage', async ({ request }) => {
                const body: { month: string; confirmed: boolean } = (await request.json()) as { month: string; confirmed: boolean };
                complete = body.confirmed;
                return HttpResponse.json({
                    month: body.month,
                    confirmed: body.confirmed,
                    revision: body.confirmed ? 'rev-2' : 'rev-3',
                    previousConfirmed: !body.confirmed,
                    outcome: 'changed'
                });
            })
        );
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<CardHarness />);

        expect(await screen.findByText('sobraram até aqui em dezembro.')).toBeInTheDocument();
        expect(screen.getByText(/Envie a fatura do cartão para detalhar esses gastos/)).toBeInTheDocument();
        expect(screen.getByText(/Ainda falta confirmar parte dos dados deste mês/)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Cartão, sem detalhe/ })).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'O mês já está completo' }));
        expect(await screen.findByRole('status')).toHaveTextContent('Mês marcado como completo.');

        await user.click(screen.getByRole('button', { name: 'Desfazer' }));
        expect(await screen.findByRole('status')).toHaveTextContent('Confirmação do mês desfeita.');
    });

    it('mostra o estado sem renda igual ao protótipo sem falar em sobra', async () => {
        server.use(
            http.get('*/spending/summary', () =>
                HttpResponse.json(
                    decemberSummary({
                        status: 'no_income',
                        incomeMinor: 0,
                        savedMinor: null
                    })
                )
            )
        );
        renderWithProviders(<CardHarness />);

        expect(await screen.findByText(/7\.250,00/)).toBeInTheDocument();
        expect(screen.getByText('saíram em dezembro, em 73 gastos.')).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'A Vera não achou a sua renda no extrato' })).toBeInTheDocument();
        expect(screen.queryByText(/sobraram/)).not.toBeInTheDocument();
    });

    it('pede escolha de conta em 422, deixa trocar a conta depois e mostra lançamentos parecidos', async () => {
        const received: ImportRequestForm[] = [];
        const card1: AccountView = accountView({ id: 'acc-1', name: 'Nubank Cartão 1', kind: 'credit_card', numberLast4: '4321' });
        const card2: AccountView = accountView({ id: 'acc-2', name: 'Nubank Cartão 2', kind: 'credit_card', numberLast4: '9876' });
        let calls: number = 0;
        server.use(
            http.get('*/spending/summary', () => HttpResponse.json(calls > 1 ? decemberSummary() : emptySummary('2026-12'))),
            http.post('*/spending/imports', async ({ request }) => {
                calls += 1;
                const parsed: ImportRequestForm = await readImportForm(request);
                received.push(parsed);
                if (parsed.fields['accountId'] === undefined) {
                    return HttpResponse.json(
                        {
                            type: 'imports.account_selection_required',
                            title: 'AccountSelectionRequiredError',
                            status: 422,
                            detail: 'choose account',
                            requestId: null,
                            meta: {
                                candidates: [
                                    {
                                        id: 'acc-1',
                                        name: 'Nubank Cartão 1',
                                        kind: 'credit_card',
                                        institutionName: 'Nubank',
                                        numberLast4: '4321',
                                        currency: 'BRL'
                                    },
                                    {
                                        id: 'acc-2',
                                        name: 'Nubank Cartão 2',
                                        kind: 'credit_card',
                                        institutionName: 'Nubank',
                                        numberLast4: '9876',
                                        currency: 'BRL'
                                    }
                                ]
                            }
                        },
                        { status: 422 }
                    );
                }
                return HttpResponse.json(
                    importCreated({
                        id: `imp-${String(calls)}`,
                        accountId: parsed.fields['accountId'],
                        accountName: parsed.fields['accountId'] === 'acc-1' ? 'Nubank Cartão 1' : 'Nubank Cartão 2',
                        inserted: 3,
                        periodEnd: '2026-12-31',
                        similar:
                            parsed.fields['accountId'] === 'acc-1'
                                ? [
                                      {
                                          transactionId: 'tx-sim-1',
                                          existingTransactionId: 'tx-old-1',
                                          date: '2026-12-10',
                                          amountMinor: -4990,
                                          description: 'PADARIA CENTRO',
                                          existingDate: '2026-12-10',
                                          existingDescription: 'PADARIA DO CENTRO'
                                      }
                                  ]
                                : []
                    }),
                    { status: 201 }
                );
            }),
            http.delete('*/spending/imports/:id', () => HttpResponse.json({ removed: 3, restored: 0, skipped: [] }))
        );
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<CardHarness accounts={[card1, card2]} />);

        await user.upload(await screen.findByLabelText('Escolher arquivo de extrato em OFX ou CSV'), statementFile('OFX', 'fatura.ofx'));
        expect(await screen.findByRole('heading', { name: 'De qual conta ou cartão é este extrato?' })).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: /Nubank Cartão 1/ }));
        expect(await screen.findByRole('heading', { name: '1 lançamento parecido já existia' })).toBeInTheDocument();
        expect(screen.getByText(/PADARIA CENTRO/)).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Manter lançamentos' }));
        expect(screen.queryByRole('heading', { name: '1 lançamento parecido já existia' })).not.toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Trocar conta' }));
        await user.click(screen.getByRole('button', { name: /Nubank Cartão 2/ }));
        expect(await screen.findByRole('status')).toHaveTextContent('Extrato movido para Nubank Cartão 2.');
        expect(received.map((item: ImportRequestForm): string | undefined => item.fields['accountId'])).toEqual([
            undefined,
            'acc-1',
            'acc-2'
        ]);
    });

    it('abre indicação de colunas para CSV desconhecido e reenvia com o mapeamento', async () => {
        const received: ImportRequestForm[] = [];
        server.use(
            http.get('*/spending/summary', () => HttpResponse.json(emptySummary('2026-12'))),
            http.post('*/spending/imports', async ({ request }) => {
                const parsed: ImportRequestForm = await readImportForm(request);
                received.push(parsed);
                if (parsed.fields['mapping'] === undefined) {
                    return HttpResponse.json(
                        { type: 'imports.mapping_required', title: 'MappingRequired', status: 422, detail: 'd', requestId: null },
                        { status: 422 }
                    );
                }
                return HttpResponse.json(importCreated({ accountName: 'Conta CSV', inserted: 2, similar: [] }), { status: 201 });
            }),
            http.post('*/spending/imports/preview', () => HttpResponse.json(genericCsvPreview()))
        );
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<CardHarness />);

        await user.upload(await screen.findByLabelText('Escolher arquivo de extrato em OFX ou CSV'), statementFile('a,b,c', 'banco.csv'));
        expect(await screen.findByRole('heading', { name: 'Como ler este CSV' })).toBeInTheDocument();
        expect(received).toHaveLength(1);
    });

    it('mostra erro acionável, permite reenviar o mesmo arquivo e bloqueia envio duplo', async () => {
        let attempts: number = 0;
        server.use(
            http.get('*/spending/summary', () => HttpResponse.json(emptySummary('2026-12'))),
            http.post('*/spending/imports', async () => {
                attempts += 1;
                if (attempts === 1) {
                    return HttpResponse.json(
                        { type: 'imports.invalid_file', title: 'InvalidFile', status: 422, detail: 'd', requestId: null },
                        { status: 422 }
                    );
                }
                await delay(60);
                return HttpResponse.json(importCreated({ inserted: 5, similar: [] }), { status: 201 });
            })
        );
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<CardHarness />);

        const input: HTMLInputElement = await screen.findByLabelText('Escolher arquivo de extrato em OFX ou CSV');
        const file: File = statementFile('OFX', 'dezembro.ofx');
        await user.upload(input, file);
        expect(await screen.findByRole('alert')).toHaveTextContent(/Baixe o extrato de novo e reenvie/);

        await Promise.all([user.upload(input, file), user.upload(input, file)]);
        await waitFor(() => {
            expect(screen.getByRole('status')).toHaveTextContent(/5 lançamentos novos/);
        });
        expect(attempts).toBe(2);
    });

    it('avisa quando o reenvio falha na troca de conta e deixa reenviar na conta antiga ou na nova', async () => {
        const card1: AccountView = accountView({ id: 'acc-1', name: 'Nubank Cartão 1', kind: 'credit_card' });
        const card2: AccountView = accountView({ id: 'acc-2', name: 'Nubank Cartão 2', kind: 'credit_card' });
        let commitCalls: number = 0;
        server.use(
            http.get('*/spending/summary', () => HttpResponse.json(commitCalls === 2 ? emptySummary('2026-12') : decemberSummary())),
            http.post('*/spending/imports', async ({ request }) => {
                commitCalls += 1;
                const parsed: ImportRequestForm = await readImportForm(request);
                if (commitCalls === 1) {
                    return HttpResponse.json(
                        importCreated({ id: 'imp-1', accountId: 'acc-1', accountName: 'Nubank Cartão 1', inserted: 4, similar: [] }),
                        { status: 201 }
                    );
                }
                if (commitCalls === 2) {
                    return HttpResponse.json(
                        { type: 'imports.currency_mismatch', title: 'CurrencyMismatch', status: 422, detail: 'd', requestId: null },
                        { status: 422 }
                    );
                }
                return HttpResponse.json(
                    importCreated({
                        id: 'imp-2',
                        accountId: parsed.fields['accountId'] ?? 'acc-1',
                        accountName: 'Nubank Cartão 1',
                        inserted: 4,
                        similar: []
                    }),
                    { status: 201 }
                );
            }),
            http.delete('*/spending/imports/:id', () => HttpResponse.json({ removed: 4, restored: 0, skipped: [] }))
        );
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<CardHarness accounts={[card1, card2]} />);

        await user.upload(await screen.findByLabelText('Escolher arquivo de extrato em OFX ou CSV'), statementFile('OFX', 'fatura.ofx'));
        await user.click(await screen.findByRole('button', { name: 'Trocar conta' }));
        await user.click(screen.getByRole('button', { name: /Nubank Cartão 2/ }));

        expect(await screen.findByRole('alert')).toHaveTextContent(/O extrato saiu de Nubank Cartão 1, mas o reenvio falhou/);
        const oldAccountBtn: HTMLElement = screen.getByRole('button', { name: /Nubank Cartão 1/ });
        expect(oldAccountBtn).toBeEnabled();
        await user.click(oldAccountBtn);
        expect(await screen.findByRole('status')).toHaveTextContent(/Nubank Cartão 1/);
    });

    it('omite Enviar outro extrato quando o mês parcial só precisa conferir entradas e mostra conta por linha com várias contas', async () => {
        const nubank: AccountView = accountView({
            id: 'acc-nubank',
            name: 'Nubank Conta',
            institutionName: 'Nubank',
            institutionLogoUrl: '/spending/institution-logos/nu-financeira'
        });
        const itau: AccountView = accountView({
            id: 'acc-itau',
            name: 'Itaú Cartão',
            kind: 'credit_card',
            institutionName: 'Itaú',
            institutionLogoUrl: '/spending/institution-logos/itau'
        });
        const entries: SurplusEntry[] = [
            {
                transactionId: 'tx-1',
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
            {
                transactionId: 'tx-2',
                accountId: 'acc-itau',
                categoryId: categoryId('groceries'),
                date: '2026-12-10',
                description: 'Mercado',
                kind: 'expense',
                amountMinor: -12000,
                countedMinor: -12000,
                cardIssue: null,
                refundOfId: null
            }
        ];
        server.use(
            http.get('*/spending/summary', () =>
                HttpResponse.json(
                    decemberSummary({
                        status: 'partial',
                        reasons: ['unverified_inflows'],
                        unverifiedInflowMinor: 50000,
                        coverage: { confirmed: false, revision: null, complete: true, incompleteAccountIds: [] },
                        entries
                    })
                )
            )
        );
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<CardHarness accounts={[nubank, itau]} />);

        expect(await screen.findByText('sobraram até aqui em dezembro.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Enviar outro extrato' })).not.toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: /Conferir os 2 lançamentos/ }));
        const dialog: HTMLElement = await screen.findByRole('dialog');
        expect(within(dialog).getByText('Nubank Conta')).toBeInTheDocument();
        expect(within(dialog).getByText('Itaú Cartão')).toBeInTheDocument();
        expect(within(dialog).getByAltText('Logo de Nubank')).toBeInTheDocument();
        expect(within(dialog).getByAltText('Logo de Itaú')).toBeInTheDocument();
    });
});
