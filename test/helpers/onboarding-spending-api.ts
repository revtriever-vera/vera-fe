import { http, HttpResponse, type RequestHandler } from 'msw';
import type { ConversationAction, ConversationMessage, ConversationPayload, OnboardingConversation } from '@/features/onboarding/types';
import { chip, closedState, conversation, message, onboardingState } from '../fixtures/onboarding';
import { card, CONSENT_CHIPS, NO_FILE_CHIP } from '../fixtures/onboarding-portfolio';
import {
    BANK_CHIPS,
    credentialsCard,
    GOAL_CHIPS,
    pluggyConnectCard,
    PREFER_STATEMENT_CHIP,
    SPEND_PATH_CHIPS,
    STATEMENT_REVIEW_CHIPS,
    statementReviewCard,
    statementUploadCard,
    uncategorizedChips,
    WIDGET_STATEMENT_CHIP
} from '../fixtures/onboarding-spending';
import { connectionView, validCredentials } from '../fixtures/spending';
import { server } from '../msw/server';
import type { SentFile } from './onboarding-portfolio-api';

export interface SpendingApi {
    readonly actions: ConversationAction[];
    readonly files: SentFile[];
    readonly credentials: unknown[];
    readonly connectResults: unknown[];
    readonly tokens: { count: number };
}

interface Script {
    conversation: OnboardingConversation;
    api: SpendingApi;
    credentialSaved: boolean;
    connections: number;
}

type Payload = Omit<ConversationPayload, 'open'>;

function vera(text: string, payload?: Payload): ConversationMessage {
    return payload === undefined ? message('vera', text) : message('vera', text, { ...payload, open: true });
}

function closeAll(messages: readonly ConversationMessage[]): ConversationMessage[] {
    return messages.map((item: ConversationMessage): ConversationMessage =>
        item.payload === undefined ? item : { ...item, payload: { ...item.payload, open: false } }
    );
}

function say(script: Script, added: readonly ConversationMessage[], patch: Partial<OnboardingConversation> = {}): void {
    script.conversation = { ...script.conversation, ...patch, messages: [...closeAll(script.conversation.messages), ...added] };
}

const ENTRIES: Readonly<Record<string, () => ConversationMessage>> = {
    spendPath: () =>
        vera('Agora os gastos. Você pode ligar a sincronização automática ou mandar o extrato.', { chips: [...SPEND_PATH_CHIPS] }),
    pluggySecret: () =>
        vera('Use sua própria conta para configurar a sincronização automática.', {
            card: credentialsCard(),
            chips: [PREFER_STATEMENT_CHIP]
        }),
    pluggyWidget: () =>
        vera('Guardei a chave cifrada e testei: está funcionando.', { card: pluggyConnectCard(), chips: [WIDGET_STATEMENT_CHIP] }),
    pluggyRange: () => vera('Recebi 1 conexão bancária.', { chips: [chip('pluggyRange.ok', 'Combinado', { type: 'PLUGGY_RANGE' })] }),
    statementBank: () => vera('De qual banco é o extrato?', { chips: [...BANK_CHIPS] }),
    statement: () => vera('Manda o extrato.', { card: statementUploadCard(), chips: [NO_FILE_CHIP] }),
    goal: () => vera('Última coisa dos gastos: quer uma meta de economia por mês?', { chips: [...GOAL_CHIPS] }),
    done: (): ConversationMessage => doneEntry()
};

function doneEntry(): ConversationMessage {
    return vera('Pronto, sua conta está montada.', {
        card: card('summary'),
        chips: [chip('dashboard', 'Ir para o painel', { type: 'GO_DASHBOARD' })]
    });
}

function enter(script: Script, step: string, before: readonly ConversationMessage[] = []): void {
    const entry: () => ConversationMessage = ENTRIES[step] ?? doneEntry;
    say(script, [...before, entry()], { step, status: step === 'done' ? 'done' : 'active', remainingSteps: step === 'done' ? 0 : 1 });
}

function person(text: string): ConversationMessage {
    return message('person', text);
}

function credentialsSaved(script: Script): void {
    if (!script.credentialSaved) {
        say(script, [vera('Ainda não encontrei uma credencial válida para a sincronização automática.', { card: credentialsCard(true) })]);
        return;
    }
    enter(script, 'pluggyWidget', [person('Chaves da sincronização automática salvas')]);
}

function pluggyConnected(script: Script): void {
    if (script.connections === 0) {
        say(script, [vera('Ainda não recebi nenhuma conexão bancária.', { card: pluggyConnectCard(), chips: [WIDGET_STATEMENT_CHIP] })]);
        return;
    }
    enter(script, 'pluggyRange');
}

type Reply = (script: Script, action: ConversationAction) => void;

const SPEND_PATH_LABELS: Readonly<Record<string, string>> = {
    pluggy: 'Sincronização automática',
    statement: 'Mandar o extrato',
    later: 'Depois'
};
const SPEND_PATH_STEPS: Readonly<Record<string, string>> = { pluggy: 'pluggySecret', statement: 'statementBank', later: 'goal' };

const REPLIES: Readonly<Partial<Record<ConversationAction['type'], Reply>>> = {
    CHOOSE_MODULES: (script: Script) => {
        script.conversation = { ...script.conversation, modules: { portfolio: false, spending: true } };
        enter(script, 'spendPath', [person('Meus gastos')]);
    },
    SPEND_PATH: (script: Script, action: ConversationAction) => {
        enter(script, SPEND_PATH_STEPS[action.path ?? 'later'] ?? 'goal', [person(SPEND_PATH_LABELS[action.path ?? 'later'] ?? '')]);
    },
    CREDENTIALS_SAVED: credentialsSaved,
    PLUGGY_CONNECTED: pluggyConnected,
    PLUGGY_RANGE: (script: Script) => {
        enter(script, 'goal', [person('Combinado')]);
    },
    PICK_BANK: (script: Script) => {
        enter(script, 'statement', [person('Nubank')]);
    },
    CONSENT: (script: Script) => {
        enter(script, 'goal', [person('Não enviar'), vera('Não enviei nada.')]);
    },
    CONFIRM_STATEMENT: (script: Script) => {
        enter(script, 'goal', [person('Salvar nos gastos'), vera('Li 38 transações e salvei em Nubank. Separei todas por categoria.')]);
    },
    REVIEW_UNCATEGORIZED: (script: Script, action: ConversationAction) => {
        enter(script, 'goal', [person(action.now === true ? 'Revisar as 3 agora' : 'Revisar depois')]);
    },
    NO_FILE: (script: Script) => {
        enter(script, 'goal', [person('Não tenho agora')]);
    },
    GOAL: (script: Script, action: ConversationAction) => {
        enter(script, 'done', [person(action.goalBps === null ? 'Sem meta por enquanto' : '20% da renda')]);
    },
    GO_DASHBOARD: (script: Script) => {
        say(script, [person('Ir para o painel')]);
    },
    ENABLE_MODULE: () => undefined
};

function receiveStatement(script: Script, file: SentFile): void {
    if (file.name.endsWith('.ofx') || file.enableModule === 'spending') {
        script.conversation = { ...script.conversation, modules: { ...script.conversation.modules, spending: true } };
        say(script, [
            person(file.enableModule === 'spending' ? 'Ligar Gastos e ler' : file.name),
            vera('Li 42 transações e salvei em Nubank. Separei por categoria; 3 ficaram sem categoria.', {
                chips: [...uncategorizedChips(3)]
            })
        ]);
        return;
    }
    if (file.modelConsent === 'true') {
        say(script, [
            person('Permitir este envio'),
            vera('Foi isso que eu vi no arquivo.', { card: statementReviewCard(), chips: [...STATEMENT_REVIEW_CHIPS] })
        ]);
        return;
    }
    say(script, [
        person(file.name),
        vera('Esse arquivo não é OFX nem CSV. Permite o envio deste arquivo?', {
            card: card('consent', { fileName: file.name, resend: { modelConsent: true } }),
            chips: [...CONSENT_CHIPS]
        })
    ]);
}

function receiveFile(script: Script, file: SentFile): void {
    if (!script.conversation.modules.spending && file.enableModule !== 'spending') {
        say(script, [
            person(file.name),
            vera('Esse parece um extrato de banco, e você deixou Gastos desligado.', {
                chips: [
                    chip('enable.spending', 'Ligar Gastos e ler', { type: 'ENABLE_MODULE', module: 'spending', fromFile: true }),
                    chip('enable.spending.skip', 'Agora não', { type: 'CONFIGURE_MODULE', module: 'spending', now: false }, true)
                ]
            })
        ]);
        return;
    }
    receiveStatement(script, file);
}

async function readFile(request: Request): Promise<SentFile> {
    const form: FormData = await request.formData();
    const file: FormDataEntryValue | null = form.get('file');
    const field = (key: string): string | null => {
        const value: FormDataEntryValue | null = form.get(key);
        return typeof value === 'string' ? value : null;
    };
    return {
        name: file instanceof Blob && 'name' in file ? file.name : '',
        modelConsent: field('modelConsent'),
        enableModule: field('enableModule')
    };
}

function connectionHandlers(script: Script): RequestHandler[] {
    return [
        http.put('*/spending/connections/credentials', async ({ request }) => {
            script.api.credentials.push(await request.json());
            script.credentialSaved = true;
            return HttpResponse.json(validCredentials());
        }),
        http.post('*/spending/connections/connect-token', () => {
            script.api.tokens.count += 1;
            return HttpResponse.json({
                accessToken: 'connect-token-1',
                connectorId: 17,
                expiresAt: '2026-11-28T12:30:00.000Z',
                webhookEnabled: true
            });
        }),
        http.post('*/spending/connections/connect-result', async ({ request }) => {
            script.api.connectResults.push(await request.json());
            script.connections += 1;
            const connection: ReturnType<typeof connectionView> = connectionView();
            return HttpResponse.json({ results: [{ itemIdHint: connection.itemIdHint, outcome: 'connected', connection }] });
        })
    ];
}

export function mockSpendingScript(initial: OnboardingConversation = conversation()): SpendingApi {
    const api: SpendingApi = { actions: [], files: [], credentials: [], connectResults: [], tokens: { count: 0 } };
    const script: Script = { conversation: initial, api, credentialSaved: false, connections: 0 };
    server.use(
        http.get('*/onboarding', () => HttpResponse.json(script.conversation.status === 'done' ? closedState() : onboardingState())),
        http.get('*/onboarding/conversation', () => HttpResponse.json(script.conversation)),
        http.post('*/onboarding/conversation/actions', async ({ request }) => {
            const action: ConversationAction = (await request.json()) as ConversationAction;
            api.actions.push(action);
            REPLIES[action.type]?.(script, action);
            return HttpResponse.json(script.conversation);
        }),
        http.post('*/onboarding/conversation/files', async ({ request }) => {
            const file: SentFile = await readFile(request);
            api.files.push(file);
            receiveFile(script, file);
            return HttpResponse.json(script.conversation);
        }),
        ...connectionHandlers(script)
    );
    return api;
}
