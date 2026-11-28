import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { OnboardingConversation } from '@/features/onboarding/types';
import { problem } from '../../../test/fixtures/auth';
import { conversation, message } from '../../../test/fixtures/onboarding';
import { card, NO_FILE_CHIP, uploadCard } from '../../../test/fixtures/onboarding-portfolio';
import { mockAssetsApi, type AssetsApi } from '../../../test/helpers/assets-api';
import { statementFile, stubNodeMultipart } from '../../../test/helpers/node-multipart';
import { mockPortfolioScript, type PortfolioApi } from '../../../test/helpers/onboarding-portfolio-api';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

const NARROW_WIDTH: number = 390;
let originalWidth: number = 0;

beforeEach(async () => {
    await stubNodeMultipart();
    originalWidth = window.innerWidth;
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: NARROW_WIDTH });
    window.dispatchEvent(new Event('resize'));
});

afterEach(() => {
    vi.unstubAllGlobals();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth });
});

function atStep(step: string, text: string, payload: Parameters<typeof message>[2]): OnboardingConversation {
    return conversation({ step, modules: { portfolio: true, spending: false }, messages: [message('vera', text, payload)] });
}

async function openChat(): Promise<void> {
    renderRouterAt('/onboarding', { signedIn: true });
    await screen.findByRole('log', { name: 'Conversa com a Vera' });
}

async function fillCdb(user: UserEvent): Promise<void> {
    await user.type(await screen.findByRole('combobox', { name: 'Emissor' }), 'xp');
    await user.click(await screen.findByRole('option', { name: /Banco XP/ }));
    await user.type(screen.getByRole('textbox', { name: 'Valor aplicado' }), '15000');
    await user.type(screen.getByRole('textbox', { name: 'Data da aplicação' }), '10032025');
    await user.type(screen.getByRole('textbox', { name: 'Vencimento' }), '10032028');
}

describe('/onboarding: renda fixa no banco', () => {
    it('grava pelo POST /fixed-income/titles e depois manda BANK_FIXED com o emissor', async () => {
        const assets: AssetsApi = mockAssetsApi();
        const api: PortfolioApi = mockPortfolioScript(
            atStep('bankFixed', 'Me conta do título no banco.', { card: card('fixedIncome'), open: true })
        );
        const user: UserEvent = userEvent.setup();
        await openChat();

        await fillCdb(user);
        await user.click(screen.getByRole('button', { name: 'Adicionar à carteira' }));

        await waitFor(() => {
            expect(api.actions).toEqual([{ type: 'BANK_FIXED', issuer: 'Banco XP' }]);
        });
        expect(assets.titleBodies).toHaveLength(1);
        expect(assets.titleBodies[0]).toMatchObject({ issuerId: 'banco-xp', appliedMinor: 1500000, maturityDate: '2028-03-10' });
        expect(await screen.findByText('Anotado.')).toBeInTheDocument();
    });

    it('se o título não grava, não manda a ação da conversa', async () => {
        mockAssetsApi();
        server.use(http.post('*/fixed-income/titles', () => HttpResponse.json(problem('core.internal', 500), { status: 500 })));
        const api: PortfolioApi = mockPortfolioScript(
            atStep('bankFixed', 'Me conta do título no banco.', { card: card('fixedIncome'), open: true })
        );
        const user: UserEvent = userEvent.setup();
        await openChat();

        await fillCdb(user);
        await user.click(screen.getByRole('button', { name: 'Adicionar à carteira' }));

        await screen.findByRole('alert');
        expect(api.actions).toEqual([]);
    });
});

describe('/onboarding: cartão de envio', () => {
    it('guia sem conferência leva o selo laranja e o CSV aparece como formato', async () => {
        mockPortfolioScript(
            atStep('extFile', 'Manda o extrato mensal.', {
                card: uploadCard('inter', 'o CSV da exchange', '.csv'),
                chips: [NO_FILE_CHIP],
                open: true
            })
        );
        await openChat();

        expect(screen.getByText('Falta conferir: caminho tirado de tutoriais e do atendimento')).toBeInTheDocument();
        expect(screen.queryByText(/Caminho conferido/)).not.toBeInTheDocument();
        expect(screen.getByText('Até 10 MB · CSV')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Ajuda do Inter (abre em nova aba)' })).toHaveAttribute('target', '_blank');
    });

    it('arquivo acima de 10 MB não é enviado e a tela avisa', async () => {
        const api: PortfolioApi = mockPortfolioScript(
            atStep('b3File', 'Manda a Negociação.', { card: uploadCard('b3neg', 'a Negociação'), chips: [NO_FILE_CHIP], open: true })
        );
        const user: UserEvent = userEvent.setup();
        await openChat();

        await user.upload(
            screen.getByLabelText('Arquivo para enviar à Vera'),
            statementFile('x'.repeat(10 * 1024 * 1024 + 1), 'grande.xlsx')
        );

        expect(await screen.findByText('Esse arquivo passa de 10 MB. Mande um menor ou divida por período.')).toBeInTheDocument();
        expect(api.files).toEqual([]);
    });

    it('cartão de uma fala antiga fica desligado', async () => {
        mockPortfolioScript(
            conversation({
                step: 'b3Movement',
                modules: { portfolio: true, spending: false },
                messages: [
                    message('vera', 'Manda a Negociação.', { card: uploadCard('b3neg', 'a Negociação'), open: false }),
                    message('vera', 'Salvei na carteira.')
                ]
            })
        );
        await openChat();

        expect(screen.getByRole('button', { name: 'Escolher arquivo' })).toBeDisabled();
    });

    it('o erro de envio aparece traduzido', async () => {
        mockPortfolioScript(
            atStep('b3File', 'Manda a Negociação.', { card: uploadCard('b3neg', 'a Negociação'), chips: [NO_FILE_CHIP], open: true })
        );
        server.use(
            http.post('*/onboarding/conversation/files', () => HttpResponse.json(problem('model.unavailable', 503), { status: 503 }))
        );
        const user: UserEvent = userEvent.setup();
        await openChat();

        await user.upload(screen.getByLabelText('Arquivo para enviar à Vera'), statementFile('pdf', 'nota.pdf', 'application/pdf'));

        expect(await screen.findByText(/A leitura desse formato está fora do ar agora/)).toBeInTheDocument();
    });
});
