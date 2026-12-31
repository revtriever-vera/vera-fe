import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { http, HttpResponse } from 'msw';
import { i18n } from '@/shared/lib/i18n';
import { problem, sessionIdentity } from '../../../test/fixtures/auth';
import { chip, conversation, message, MODULE_CHIPS, welcomeMessage } from '../../../test/fixtures/onboarding';
import { failConversationActions, mockConversationApi, type ConversationApi } from '../../../test/helpers/onboarding-conversation-api';
import { server } from '../../../test/msw/server';
import type { ConversationCard, ConversationMessage } from '@/features/onboarding/types';
import { openNotices } from '../../../test/helpers/notices';
import { renderRouterAt } from '../../../test/router';

const NARROW_WIDTH: number = 390;
let originalWidth: number = 0;

beforeEach(() => {
    originalWidth = window.innerWidth;
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: NARROW_WIDTH });
    window.dispatchEvent(new Event('resize'));
});

afterEach(async () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth });
    await i18n.changeLanguage('pt-BR');
});

function progressItem(name: RegExp): HTMLElement {
    const list: HTMLElement = screen.getByRole('list', { name: 'Progresso da configuração' });
    return within(list).getByText(name);
}

async function openChat(path: string = '/onboarding'): Promise<AnyRouter> {
    const router: AnyRouter = renderRouterAt(path, { signedIn: true });
    await screen.findByRole('log', { name: 'Conversa com a Vera' });
    return router;
}

describe('/onboarding: boas-vindas e escolha de módulos', () => {
    it('uma conta nova cai no chat com as boas-vindas e os 4 botões', async () => {
        mockConversationApi();
        const router: AnyRouter = await openChat('/');

        expect(router.state.location.pathname).toBe('/onboarding');
        expect(screen.getByText(/Oi, Maria! Eu sou a Vera/)).toBeInTheDocument();
        const chips: HTMLElement = screen.getByRole('group', { name: 'Respostas sugeridas' });
        expect(
            within(chips)
                .getAllByRole('button')
                .map((button: HTMLElement) => button.textContent)
        ).toEqual(['Meus investimentos', 'Meus gastos', 'Os dois', 'Ainda não sei']);
        expect(progressItem(/Módulos: em andamento/)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Continuar depois' })).toBeEnabled();
        expect(screen.getByRole('button', { name: 'Concluir agora' })).toBeEnabled();
        expect(screen.getByRole('textbox', { name: 'Mensagem para a Vera' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Anexar arquivo' })).toBeInTheDocument();
    });

    it('escolher um módulo manda a ação do botão, mostra a fala seguinte e atualiza o progresso', async () => {
        const api: ConversationApi = mockConversationApi();
        const user: UserEvent = userEvent.setup();
        await openChat();

        await user.click(screen.getByRole('button', { name: 'Meus investimentos' }));

        expect(await screen.findByText('De onde vêm seus investimentos?')).toBeInTheDocument();
        expect(api.actions).toEqual([{ type: 'CHOOSE_MODULES', portfolio: true, spending: false }]);
        expect(progressItem(/Módulos: concluído/)).toBeInTheDocument();
        expect(progressItem(/Investimentos: em andamento/)).toBeInTheDocument();
        expect(progressItem(/Gastos: desligado/)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Nenhum desses' })).toBeEnabled();
    });

    it('desabilita os botões das falas antigas', async () => {
        mockConversationApi();
        const user: UserEvent = userEvent.setup();
        await openChat();

        await user.click(screen.getByRole('button', { name: 'Os dois' }));
        await screen.findByText('De onde vêm seus investimentos?');

        expect(screen.getByRole('button', { name: 'Meus gastos' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Ainda não sei' })).toBeDisabled();
    });
});

describe('/onboarding: sair, voltar e concluir', () => {
    it('Continuar depois leva ao painel com o aviso no sino, que reabre a conversa com o histórico', async () => {
        const api: ConversationApi = mockConversationApi();
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = await openChat();
        await user.click(screen.getByRole('button', { name: 'Meus investimentos' }));
        await screen.findByText('De onde vêm seus investimentos?');

        await user.click(screen.getByRole('button', { name: 'Continuar depois' }));

        expect(await screen.findByRole('button', { name: 'Avisos: 1 aviso' })).toBeInTheDocument();
        expect(router.state.location.pathname).toBe('/net-worth');
        const list: HTMLElement = await openNotices(user);
        await user.click(within(list).getByRole('button', { name: /Continuar configuração · 1 etapa pela frente/ }));

        expect(await screen.findByText('Que bom te ver de volta.')).toBeInTheDocument();
        expect(router.state.location.pathname).toBe('/onboarding');
        expect(screen.getByText('De onde vêm seus investimentos?')).toBeInTheDocument();
        expect(api.actions.map((action) => action.type)).toEqual(['CHOOSE_MODULES', 'SKIP', 'RESUME']);
    });

    it('não mostra as notas de sistema na conversa', async () => {
        mockConversationApi(
            conversation({
                status: 'paused',
                messages: [
                    welcomeMessage(),
                    message('vera', 'Tudo bem. Guardei a conversa.'),
                    message('system', 'A pessoa vai para o painel.')
                ]
            })
        );
        await openChat();

        expect(screen.getByText('Tudo bem. Guardei a conversa.')).toBeInTheDocument();
        expect(screen.queryByText('A pessoa vai para o painel.')).not.toBeInTheDocument();
    });

    it('em pausa, a faixa oferece Continuar configuração com as etapas que faltam', async () => {
        const api: ConversationApi = mockConversationApi(conversation({ status: 'paused', remainingSteps: 2 }));
        const user: UserEvent = userEvent.setup();
        await openChat();

        expect(screen.getByText('Você saiu no meio. Faltam 2 etapas.')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Continuar configuração' }));

        expect(await screen.findByText('Tudo o que você faz aqui fica salvo.')).toBeInTheDocument();
        expect(api.actions).toEqual([{ type: 'RESUME' }]);
    });

    it('Concluir agora mostra o resumo e as pendências, e o portão deixa de mandar para /onboarding', async () => {
        mockConversationApi();
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = await openChat();
        await user.click(screen.getByRole('button', { name: 'Meus investimentos' }));
        await screen.findByText('De onde vêm seus investimentos?');

        await user.click(screen.getByRole('button', { name: 'Concluir agora' }));

        expect(await screen.findByText('Configuração concluída. A conversa fica salva aqui.')).toBeInTheDocument();
        expect(screen.getByText('Configuração: Investimentos')).toBeInTheDocument();
        expect(screen.getByText('Gastos está desligado. Para ligar, vá em Configurações › Módulos ou peça aqui.')).toBeInTheDocument();
        expect(progressItem(/Pronto: concluído/)).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Ir para o painel' }));

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/net-worth');
        });
        await router.navigate({ to: '/' });
        expect(await screen.findByRole('navigation', { name: 'Navegação principal' })).toBeInTheDocument();
        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/net-worth');
        });
        expect(screen.queryByRole('region', { name: 'Continuar configuração' })).not.toBeInTheDocument();
    });

    it('recarregar no meio traz o histórico e o progresso do servidor', async () => {
        mockConversationApi(
            conversation({
                step: 'spendPath',
                modules: { portfolio: true, spending: true },
                remainingSteps: 1,
                messages: [
                    { ...welcomeMessage(), payload: { chips: [...MODULE_CHIPS], open: false } },
                    message('person', 'Os dois'),
                    message('vera', 'Agora os gastos.', { card: { type: 'sources' }, open: true })
                ]
            })
        );
        await openChat();

        expect(screen.getByText('Os dois', { selector: 'p' })).toBeInTheDocument();
        expect(progressItem(/Investimentos: concluído/)).toBeInTheDocument();
        expect(progressItem(/Gastos: em andamento/)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Meus investimentos' })).toBeDisabled();
    });
});

describe('/onboarding: botões, texto e erros', () => {
    it('mantém habilitado o botão de fala antiga que o servidor manda manter', async () => {
        mockConversationApi(
            conversation({
                messages: [
                    message('vera', 'Escolha uma fonte.', { chips: [chip('later', 'Mandar depois', { type: 'NO_FILE' })], open: true }),
                    message('vera', 'Ou mande o arquivo aqui.')
                ]
            })
        );
        await openChat();

        expect(screen.getByRole('button', { name: 'Mandar depois' })).toBeEnabled();
    });

    it('manda o texto digitado como TEXT e mostra a resposta', async () => {
        const api: ConversationApi = mockConversationApi();
        const user: UserEvent = userEvent.setup();
        await openChat();

        expect(screen.getByRole('button', { name: 'Enviar' })).toBeDisabled();
        await user.type(screen.getByRole('textbox', { name: 'Mensagem para a Vera' }), '  quanto custa?  {Enter}');

        expect(await screen.findByText('Aqui eu sigo um roteiro curto.')).toBeInTheDocument();
        expect(api.actions).toEqual([{ type: 'TEXT', text: 'quanto custa?' }]);
        expect(screen.getByRole('textbox', { name: 'Mensagem para a Vera' })).toHaveValue('');
    });

    it('avisa quando a opção não vale mais e recarrega a conversa', async () => {
        mockConversationApi();
        failConversationActions('onboarding.action_out_of_step', 409);
        const user: UserEvent = userEvent.setup();
        await openChat();

        await user.click(screen.getByRole('button', { name: 'Meus gastos' }));

        expect(await screen.findByText('Essa opção não vale mais. A conversa foi atualizada.')).toBeInTheDocument();
    });

    it('mostra o erro genérico quando a ação falha', async () => {
        mockConversationApi();
        failConversationActions('core.internal', 500);
        const user: UserEvent = userEvent.setup();
        await openChat();

        await user.click(screen.getByRole('button', { name: 'Concluir agora' }));

        expect(await screen.findByText('Não foi possível concluir agora. Tente novamente em instantes.')).toBeInTheDocument();
    });

    it('o clipe abre a escolha de arquivo de qualquer formato', async () => {
        mockConversationApi();
        const user: UserEvent = userEvent.setup();
        await openChat();
        const input: HTMLInputElement = screen.getByLabelText('Arquivo para enviar à Vera');
        const opened: string[] = [];
        input.addEventListener('click', (): void => {
            opened.push(input.accept);
        });

        await user.click(screen.getByRole('button', { name: 'Anexar arquivo' }));

        expect(opened).toEqual(['']);
    });

    it('um cartão que a tela ainda não desenha vira Em breve aqui', async () => {
        mockConversationApi(
            conversation({
                messages: [message('vera', 'Um cartão novo.', { card: { type: 'futureCard' } as unknown as ConversationCard, open: true })]
            })
        );
        await openChat();

        expect(screen.getByText('Em breve aqui')).toBeInTheDocument();
    });
});

describe('/onboarding: carga, papel e idioma', () => {
    it('mostra o aviso com nova tentativa quando a conversa não carrega', async () => {
        mockConversationApi();
        let fail: boolean = true;
        server.use(
            http.get('*/onboarding/conversation', () =>
                fail ? HttpResponse.json(problem('core.internal', 500), { status: 500 }) : HttpResponse.json(conversation())
            )
        );
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/onboarding', { signedIn: true });

        expect(await screen.findByText('Não foi possível carregar a conversa.')).toBeInTheDocument();
        fail = false;
        await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));

        expect(await screen.findByRole('log', { name: 'Conversa com a Vera' })).toBeInTheDocument();
    });

    it('em inglês, a casca do chat fala inglês', async () => {
        mockConversationApi();
        renderRouterAt('/onboarding', { signedIn: true });
        server.use(http.get('*/auth/me', (): Response => HttpResponse.json(sessionIdentity({ locale: 'en' }))));

        expect(await screen.findByRole('log', { name: 'Conversation with Vera' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Continue later' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Finish now' })).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Message to Vera' })).toBeInTheDocument();
    });
});

describe('/onboarding: perguntas com IA no fim (hill climb #533)', () => {
    function aiStep(): ConversationMessage {
        return message('vera', 'Por último: quer que eu responda suas perguntas sobre os seus números com IA, no Perguntar à Vera?', {
            card: { type: 'aiConsent' } as ConversationCard,
            chips: [
                chip('aiConsent.allow', 'Permitir', { type: 'AI_CONSENT', allow: true }),
                chip('aiConsent.decline', 'Agora não', { type: 'AI_CONSENT', allow: false }, true)
            ],
            open: true
        });
    }

    it('mostra o aviso do que vai ao modelo e Permitir manda a ação da conversa', async () => {
        const api: ConversationApi = mockConversationApi(
            conversation({ step: 'aiConsent', remainingSteps: 0, modules: { portfolio: true, spending: false }, messages: [aiStep()] })
        );
        const user: UserEvent = userEvent.setup();
        await openChat();

        expect(screen.getByRole('heading', { name: 'O que vai para o modelo' })).toBeInTheDocument();
        expect(screen.getByText(/Para responder sobre os seus números, a Vera envia totais agregados/)).toBeInTheDocument();
        expect(screen.getByText(/Dá para desligar em Configurações › Dados e privacidade/)).toBeInTheDocument();
        expect(progressItem(/Investimentos: concluído/)).toBeInTheDocument();
        expect(progressItem(/Pronto: em andamento/)).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Permitir' }));

        await waitFor(() => {
            expect(api.actions).toEqual([{ type: 'AI_CONSENT', allow: true }]);
        });
    });
});
