import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { conversation, message } from '../../../test/fixtures/onboarding';
import { CONSENT_CHIPS, card } from '../../../test/fixtures/onboarding-portfolio';
import { statementFile, stubNodeMultipart } from '../../../test/helpers/node-multipart';
import { mockPortfolioScript, type PortfolioApi } from '../../../test/helpers/onboarding-portfolio-api';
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

const XLSX: string = 'application/vnd.ms-excel';
const NEGOCIACAO = (): File => statementFile('xlsx', 'negociacao-b3.xlsx', XLSX);
const MOVIMENTACAO = (): File => statementFile('xlsx', 'movimentacao-b3.xlsx', XLSX);
const POSICAO = (): File => statementFile('xlsx', 'posicao-b3.xlsx', XLSX);
const PRINT = (): File => statementFile('png', 'print-carteira.png', 'image/png');
const OFX = (): File => statementFile('ofx', 'extrato.ofx', 'application/x-ofx');

async function openChat(): Promise<AnyRouter> {
    const router: AnyRouter = renderRouterAt('/onboarding', { signedIn: true });
    await screen.findByRole('log', { name: 'Conversa com a Vera' });
    return router;
}

function lastUploadZone(): HTMLElement {
    const zones: HTMLElement[] = screen.getAllByRole('group', { name: 'Enviar o arquivo' });
    const zone: HTMLElement | undefined = zones.at(-1);
    if (zone === undefined) {
        throw new Error('sem área de envio');
    }
    return zone;
}

function fileInput(): HTMLElement {
    return screen.getByLabelText('Arquivo para enviar à Vera');
}

async function pickSources(user: UserEvent, ...labels: string[]): Promise<void> {
    await user.click(screen.getByRole('button', { name: 'Meus investimentos' }));
    for (const label of labels) {
        await user.click(await screen.findByRole('checkbox', { name: new RegExp(label) }));
    }
    await user.click(screen.getByRole('button', { name: 'Continuar' }));
}

async function lastEnabled(name: string): Promise<HTMLElement> {
    let found: HTMLElement | undefined;
    await waitFor(() => {
        found = screen.getAllByRole('button', { name }).find((button: HTMLElement) => !button.hasAttribute('disabled'));
        expect(found).toBeDefined();
    });
    return found as HTMLElement;
}

async function confirmReview(user: UserEvent): Promise<void> {
    await user.click(await lastEnabled('Adicionar à carteira'));
}

describe('/onboarding: roteiro "Só investimentos"', () => {
    it('"Definir agora" faz o "Ir para o painel" abrir a carteira-alvo já preenchida', async () => {
        const api: PortfolioApi = mockPortfolioScript();
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = await openChat();

        await pickSources(user, 'Corretora no Brasil');
        await screen.findByText('Negociação da B3 (compras e vendas)');
        fireEvent.drop(lastUploadZone(), { dataTransfer: { files: [NEGOCIACAO()] } });
        await confirmReview(user);
        await screen.findByText(/Movimentação da B3/, { selector: 'summary' });
        await user.upload(fileInput(), MOVIMENTACAO());
        await confirmReview(user);
        await user.click(await lastEnabled('Definir agora'));
        await user.click(await screen.findByRole('button', { name: 'Ir para o painel' }));

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/net-worth');
        });
        expect(router.state.location.search).toMatchObject({ open: 'targets' });
        expect(api.actions.at(-2)).toEqual({ type: 'TARGET', choice: 'now' });
    });

    it('marca a B3, manda Negociação e Movimentação, confere e chega ao resumo', async () => {
        const api: PortfolioApi = mockPortfolioScript();
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = await openChat();

        await pickSources(user, 'Corretora no Brasil');
        await screen.findByText('Negociação da B3 (compras e vendas)');
        fireEvent.drop(lastUploadZone(), { dataTransfer: { files: [NEGOCIACAO()] } });

        const review: HTMLElement = await screen.findByRole('table', { name: 'Foi isso que eu vi no arquivo' });
        expect(within(review).getByText('PETR4')).toBeInTheDocument();
        expect(within(review).getByText('300')).toBeInTheDocument();
        await confirmReview(user);

        await screen.findByText(/Movimentação da B3/, { selector: 'summary' });
        await user.click(within(lastUploadZone()).getByRole('button', { name: 'Escolher arquivo' }));
        await user.upload(fileInput(), MOVIMENTACAO());
        await confirmReview(user);
        await user.click(await lastEnabled('Depois'));
        await user.click(await screen.findByRole('button', { name: 'Ir para o painel' }));

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/net-worth');
        });
        expect(api.actions.map((action) => action.type)).toEqual([
            'CHOOSE_MODULES',
            'PICK_SOURCES',
            'CONFIRM_IMPORT',
            'CONFIRM_IMPORT',
            'TARGET',
            'GO_DASHBOARD'
        ]);
        expect(api.actions[1]).toEqual({ type: 'PICK_SOURCES', sources: ['b3'] });
        expect(api.files).toEqual([
            { name: 'negociacao-b3.xlsx', modelConsent: null, enableModule: null },
            { name: 'movimentacao-b3.xlsx', modelConsent: null, enableModule: null }
        ]);
    });

    it('o guia mostra os passos, o link em nova aba e o selo verde de conferido', async () => {
        mockPortfolioScript();
        const user: UserEvent = userEvent.setup();
        await openChat();

        await pickSources(user, 'Corretora no Brasil');

        const link: HTMLElement = await screen.findByRole('link', { name: /Área do Investidor da B3/ });
        expect(link).toHaveAttribute('href', 'https://www.investidor.b3.com.br/login');
        expect(link).toHaveAttribute('target', '_blank');
        expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        expect(link).toHaveAccessibleName('Área do Investidor da B3 (abre em nova aba)');
        expect(screen.getByText('Caminho conferido na ajuda oficial em 28/11/2026')).toBeInTheDocument();
        expect(screen.getByText('"Extratos"', { selector: 'b' })).toBeInTheDocument();
        expect(screen.getByText('Arraste a Negociação (Excel é o melhor) aqui')).toBeInTheDocument();
        expect(screen.getByText('Até 10 MB · qualquer formato')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /exemplo/i })).not.toBeInTheDocument();
    });

    it('sem nenhuma caixa marcada, o botão vira Nenhum desses e manda a lista vazia', async () => {
        const api: PortfolioApi = mockPortfolioScript();
        const user: UserEvent = userEvent.setup();
        await openChat();

        await user.click(screen.getByRole('button', { name: 'Meus investimentos' }));
        await user.click(await screen.findByRole('button', { name: 'Nenhum desses' }));

        await screen.findByText('Quer definir a carteira-alvo agora?');
        expect(api.actions[1]).toEqual({ type: 'PICK_SOURCES', sources: [] });
        expect(screen.getByRole('checkbox', { name: /Cripto/ })).toBeDisabled();
    });
});

async function reachConsent(user: UserEvent): Promise<void> {
    await pickSources(user, 'Cripto');
    await user.click(await screen.findByRole('button', { name: 'Carteira própria' }));
    await screen.findByText('Saldos da sua carteira de cripto');
    await user.upload(fileInput(), PRINT());
    await screen.findByRole('heading', { name: 'O que vai para o modelo' });
}

describe('/onboarding: roteiro "Cripto na carteira própria"', () => {
    it('pede a permissão, reenvia o mesmo arquivo com modelConsent e avisa que falta o preço de compra', async () => {
        const api: PortfolioApi = mockPortfolioScript();
        const user: UserEvent = userEvent.setup();
        await openChat();
        await reachConsent(user);

        expect(screen.getByText(/O arquivo print-carteira\.png, uma vez/)).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Permitir este envio' }));

        const review: HTMLElement = await screen.findByRole('table', { name: 'Foi isso que eu vi no arquivo' });
        expect(within(review).getByText('0,04213')).toBeInTheDocument();
        expect(screen.getByText('Sem preço de compra: você informa o preço médio depois, na carteira.')).toBeInTheDocument();
        await confirmReview(user);
        await user.click(await lastEnabled('Depois'));

        expect(await screen.findByRole('button', { name: 'Ir para o painel' })).toBeEnabled();
        expect(api.files).toEqual([
            { name: 'print-carteira.png', modelConsent: null, enableModule: null },
            { name: 'print-carteira.png', modelConsent: 'true', enableModule: null }
        ]);
        expect(api.actions.map((action) => action.type)).toEqual([
            'CHOOSE_MODULES',
            'PICK_SOURCES',
            'PICK_EXCHANGE',
            'CONFIRM_IMPORT',
            'TARGET'
        ]);
    });

    it('negar a permissão não envia o arquivo e só manda CONSENT com allow false', async () => {
        const api: PortfolioApi = mockPortfolioScript();
        const user: UserEvent = userEvent.setup();
        await openChat();
        await reachConsent(user);

        await user.click(screen.getByRole('button', { name: 'Não enviar' }));

        expect(await screen.findByText(/Não enviei nada/)).toBeInTheDocument();
        expect(api.files).toHaveLength(1);
        expect(api.files[0]?.modelConsent).toBeNull();
        expect(api.actions.at(-1)).toEqual({ type: 'CONSENT', allow: false });
        expect(screen.getByRole('button', { name: 'Permitir este envio' })).toBeDisabled();
    });

    it('depois de recarregar, Permitir pede o arquivo de novo e manda com modelConsent', async () => {
        const api: PortfolioApi = mockPortfolioScript(
            conversation({
                step: 'cryptoPrint',
                modules: { portfolio: true, spending: false },
                messages: [
                    message('vera', 'Permite o envio deste arquivo?', {
                        card: card('consent', { fileName: 'print-carteira.png' }),
                        chips: [...CONSENT_CHIPS],
                        open: true
                    })
                ]
            })
        );
        const user: UserEvent = userEvent.setup();
        await openChat();

        await user.click(screen.getByRole('button', { name: 'Permitir este envio' }));
        await user.upload(fileInput(), PRINT());

        await screen.findByRole('table', { name: 'Foi isso que eu vi no arquivo' });
        expect(api.files).toEqual([{ name: 'print-carteira.png', modelConsent: 'true', enableModule: null }]);
        expect(api.actions).toEqual([]);
    });
});

describe('/onboarding: roteiro "Fora do roteiro"', () => {
    it('pergunta solta, arquivo antes da hora, Posição no lugar da Movimentação, pausa e arquivo de outro módulo', async () => {
        const api: PortfolioApi = mockPortfolioScript();
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = await openChat();

        await user.type(screen.getByRole('textbox', { name: 'Mensagem para a Vera' }), 'quanto rendeu minha carteira?{Enter}');
        await screen.findByText(/Perguntar à Vera/);
        await user.click(screen.getByRole('button', { name: 'Anexar arquivo' }));
        await user.upload(fileInput(), NEGOCIACAO());
        await confirmReview(user);
        await screen.findByText(/Movimentação da B3/, { selector: 'summary' });
        fireEvent.drop(lastUploadZone(), { dataTransfer: { files: [POSICAO()] } });
        expect(await screen.findByText(/Esse é o relatório de Posição/)).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Continuar depois' }));
        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/net-worth');
        });
        await router.navigate({ to: '/onboarding' });
        await screen.findByRole('log', { name: 'Conversa com a Vera' });
        await user.upload(fileInput(), OFX());
        await user.click(await screen.findByRole('button', { name: 'Retomar a configuração' }));
        await screen.findByText('Que bom te ver de volta.');
        await user.type(screen.getByRole('textbox', { name: 'Mensagem para a Vera' }), 'quero ligar gastos também{Enter}');

        expect(await screen.findByRole('button', { name: 'Configurar agora' })).toBeEnabled();
        expect(api.files.map((file) => file.name)).toEqual(['negociacao-b3.xlsx', 'posicao-b3.xlsx', 'extrato.ofx']);
        expect(api.actions.map((action) => action.type)).toEqual(['TEXT', 'CONFIRM_IMPORT', 'SKIP', 'RESUME', 'TEXT']);
    });

    it('arquivo de investimento com o módulo desligado: Ligar Investimentos e ler reenvia o mesmo arquivo', async () => {
        const api: PortfolioApi = mockPortfolioScript(
            conversation({
                step: 'spendPath',
                modules: { portfolio: false, spending: true },
                messages: [message('vera', 'Agora os gastos.')]
            })
        );
        const user: UserEvent = userEvent.setup();
        await openChat();

        await user.upload(fileInput(), NEGOCIACAO());
        await user.click(await screen.findByRole('button', { name: 'Ligar Investimentos e ler' }));

        await screen.findByRole('table', { name: 'Foi isso que eu vi no arquivo' });
        expect(api.files).toEqual([
            { name: 'negociacao-b3.xlsx', modelConsent: null, enableModule: null },
            { name: 'negociacao-b3.xlsx', modelConsent: null, enableModule: 'portfolio' }
        ]);
        expect(api.actions).toEqual([]);
    });
});
