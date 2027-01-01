import { http, HttpResponse, type RequestHandler } from 'msw';
import type { ConversationAction, ConversationMessage, ConversationPayload, OnboardingConversation } from '@/features/onboarding/types';
import type { StartConnectionBody } from '@/features/spending/connections/types';
import type { ConnectionView } from '@/features/spending/types';
import { chip, closedState, conversation, message, onboardingState } from '../fixtures/onboarding';
import { card, CONSENT_CHIPS, NO_FILE_CHIP } from '../fixtures/onboarding-portfolio';
import {
    BANK_CHIPS,
    bankConnectCard,
    GOAL_CHIPS,
    PREFER_STATEMENT_CHIP,
    SPEND_PATH_CHIPS,
    STATEMENT_REVIEW_CHIPS,
    statementReviewCard,
    statementUploadCard,
    uncategorizedChips
} from '../fixtures/onboarding-spending';
import { canonicalInstitutions, connectionView, notConfiguredCredentials } from '../fixtures/spending';
import { server } from '../msw/server';
import type { SentFile } from './onboarding-portfolio-api';

export interface SpendingScriptOptions {
    readonly authorizationUrl?: string | null;
    readonly connections?: ConnectionView[];
    readonly checkStatus?: ConnectionView['status'];
}

export interface SpendingApi {
    readonly actions: ConversationAction[];
    readonly files: SentFile[];
    readonly started: StartConnectionBody[];
    connections: ConnectionView[];
}

interface Script {
    conversation: OnboardingConversation;
    api: SpendingApi;
    authorizationUrl: string | null;
    checkStatus: ConnectionView['status'];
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
    bankConnect: () =>
        vera('Escolha seu banco abaixo para trazer os gastos automaticamente pelo Open Finance. É só leitura: nada sai da sua conta.', {
            card: bankConnectCard(),
            chips: [PREFER_STATEMENT_CHIP]
        }),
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

function hasAuthorized(connections: readonly ConnectionView[]): boolean {
    return connections.some((item: ConnectionView): boolean => item.status === 'active');
}

function bankConnected(script: Script): void {
    if (!hasAuthorized(script.api.connections)) {
        say(
            script,
            [
                vera(
                    'Ainda não recebi a autorização do banco. Conclua no app do banco e volte aqui; se preferir, dá para mandar o extrato.',
                    {
                        card: bankConnectCard(),
                        chips: [PREFER_STATEMENT_CHIP]
                    }
                )
            ],
            { step: 'bankConnect' }
        );
        return;
    }
    enter(script, 'goal', [vera('Banco conectado. Os gastos aparecem aqui assim que chegarem.')]);
}

type Reply = (script: Script, action: ConversationAction) => void;

const SPEND_PATH_LABELS: Readonly<Record<string, string>> = {
    bank: 'Sincronização automática',
    statement: 'Mandar o extrato',
    later: 'Depois'
};
const SPEND_PATH_STEPS: Readonly<Record<string, string>> = { bank: 'bankConnect', statement: 'statementBank', later: 'goal' };

const REPLIES: Readonly<Partial<Record<ConversationAction['type'], Reply>>> = {
    CHOOSE_MODULES: (script: Script) => {
        script.conversation = { ...script.conversation, modules: { portfolio: false, spending: true } };
        enter(script, 'spendPath', [person('Meus gastos')]);
    },
    SPEND_PATH: (script: Script, action: ConversationAction) => {
        const label: string =
            action.path === 'statement' && script.conversation.step === 'bankConnect'
                ? PREFER_STATEMENT_CHIP.label
                : (SPEND_PATH_LABELS[action.path ?? 'later'] ?? '');
        enter(script, SPEND_PATH_STEPS[action.path ?? 'later'] ?? 'goal', [person(label)]);
    },
    BANK_CONNECTED: bankConnected,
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
        http.get('*/spending/connections/institutions', () => HttpResponse.json(canonicalInstitutions())),
        http.get('*/spending/connections', () =>
            HttpResponse.json({ credentials: notConfiguredCredentials(), connections: script.api.connections })
        ),
        http.post('*/spending/connections', async ({ request }) => {
            const body: StartConnectionBody = (await request.json()) as StartConnectionBody;
            script.api.started.push(body);
            const created: ConnectionView = connectionView({
                id: `conn-${String(body.connectorId)}`,
                connectorName: body.connectorId === 612 ? 'Nubank' : 'Itaú',
                status: 'awaiting_authorization',
                lastSuccessAt: null,
                accounts: [],
                lastRun: null
            });
            script.api.connections = [created, ...script.api.connections];
            return HttpResponse.json({ connection: created, authorizationUrl: script.authorizationUrl }, { status: 201 });
        }),
        http.post('*/spending/connections/:id/check', ({ params }) => {
            const id: string = String(params['id']);
            const existing: ConnectionView | undefined = script.api.connections.find((item: ConnectionView): boolean => item.id === id);
            const updated: ConnectionView = connectionView({
                ...(existing ?? { id, connectorName: 'Nubank' }),
                status: script.checkStatus,
                lastSuccessAt: script.checkStatus === 'active' ? '2026-10-01T12:00:00.000Z' : null,
                accounts:
                    script.checkStatus === 'active'
                        ? [{ accountId: 'acc-nubank', name: 'Nubank Conta', kind: 'checking', numberLast4: '8765' }]
                        : []
            });
            script.api.connections = [updated, ...script.api.connections.filter((item: ConnectionView): boolean => item.id !== id)];
            return HttpResponse.json({ connection: updated });
        })
    ];
}

export function mockSpendingScript(initial: OnboardingConversation = conversation(), options: SpendingScriptOptions = {}): SpendingApi {
    const api: SpendingApi = { actions: [], files: [], started: [], connections: [...(options.connections ?? [])] };
    const script: Script = {
        conversation: initial,
        api,
        authorizationUrl: options.authorizationUrl ?? null,
        checkStatus: options.checkStatus ?? 'active'
    };
    server.use(
        http.get('*/onboarding', () =>
            HttpResponse.json(
                script.conversation.status === 'done'
                    ? closedState()
                    : onboardingState({
                          script: {
                              status: script.conversation.status,
                              step: script.conversation.step,
                              remainingSteps: script.conversation.remainingSteps,
                              pending: script.conversation.pending.map((item) => ({ ...item, automatic: false }))
                          }
                      })
            )
        ),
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
