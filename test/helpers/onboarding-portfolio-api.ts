import { http, HttpResponse, type RequestHandler } from 'msw';
import type { ConversationAction, ConversationMessage, ConversationPayload, OnboardingConversation } from '@/features/onboarding/types';
import { chip, closedState, conversation, message, onboardingState } from '../fixtures/onboarding';
import {
    B3_ROWS,
    card,
    CONSENT_CHIPS,
    EXCHANGE_CHIPS,
    NO_FILE_CHIP,
    REVIEW_CHIPS,
    reviewCard,
    SOURCE_OPTIONS,
    TARGET_CHIPS,
    uploadCard,
    WALLET_ROWS
} from '../fixtures/onboarding-portfolio';
import { server } from '../msw/server';

export interface SentFile {
    readonly name: string;
    readonly modelConsent: string | null;
    readonly enableModule: string | null;
}

export interface PortfolioApi {
    readonly actions: ConversationAction[];
    readonly files: SentFile[];
    readonly current: () => OnboardingConversation;
}

interface Script {
    conversation: OnboardingConversation;
    plan: string[];
    actions: ConversationAction[];
    files: SentFile[];
}

type Payload = Omit<ConversationPayload, 'open'>;

function vera(text: string, payload?: Payload): ConversationMessage {
    return payload === undefined ? message('vera', text) : message('vera', text, { ...payload, open: true });
}

const ENTRIES: Readonly<Record<string, () => ConversationMessage>> = {
    sources: () =>
        vera('Onde estão seus investimentos hoje? Pode marcar mais de um.', { card: card('sources', { options: SOURCE_OPTIONS }) }),
    b3File: () =>
        vera('Na B3 são dois arquivos em Excel: primeiro a Negociação, com suas compras e vendas.', {
            card: uploadCard('b3neg', 'a Negociação (Excel é o melhor)'),
            chips: [NO_FILE_CHIP]
        }),
    b3Movement: () =>
        vera('Agora a Movimentação: é ela que traz proventos, desdobramentos e transferências.', {
            card: uploadCard('b3mov', 'a Movimentação (Excel é o melhor)'),
            chips: [NO_FILE_CHIP]
        }),
    cryptoExchange: () => vera('Onde está sua cripto? Se estiver em mais de um lugar, começa pelo maior.', { chips: [...EXCHANGE_CHIPS] }),
    cryptoPrint: () =>
        vera('Na carteira própria não tem extrato para exportar. Me manda um print dos saldos.', {
            card: uploadCard('selfcustody', 'o print ou arquivo com os saldos'),
            chips: [NO_FILE_CHIP]
        }),
    bankFixed: () => vera('Me conta do título no banco.', { card: card('fixedIncome', { submit: 'POST /fixed-income/titles' }) }),
    target: () => vera('Quer definir a carteira-alvo agora?', { chips: [...TARGET_CHIPS] }),
    done: (): ConversationMessage => doneEntry()
};

function doneEntry(): ConversationMessage {
    return vera('Pronto, sua conta está montada. Aqui está o que ficou:', {
        card: card('summary'),
        chips: [chip('dashboard', 'Ir para o painel', { type: 'GO_DASHBOARD' })]
    });
}

function closeAll(messages: readonly ConversationMessage[]): ConversationMessage[] {
    return messages.map((item: ConversationMessage): ConversationMessage =>
        item.payload === undefined ? item : { ...item, payload: { ...item.payload, open: false } }
    );
}

function say(script: Script, added: readonly ConversationMessage[], patch: Partial<OnboardingConversation> = {}): void {
    script.conversation = { ...script.conversation, ...patch, messages: [...closeAll(script.conversation.messages), ...added] };
}

function enter(script: Script, step: string, before: readonly ConversationMessage[] = []): void {
    const done: boolean = step === 'done' || ENTRIES[step] === undefined;
    const entry: () => ConversationMessage = ENTRIES[step] ?? doneEntry;
    say(script, [...before, entry()], { step, status: done ? 'done' : 'active', remainingSteps: done ? 0 : script.plan.length + 1 });
}

function advance(script: Script, before: readonly ConversationMessage[]): void {
    enter(script, script.plan.shift() ?? 'done', before);
}

function addPending(script: Script, key: string, label: string): void {
    script.conversation = { ...script.conversation, pending: [...script.conversation.pending, { key, label }] };
}

const SOURCE_STEPS: Readonly<Record<string, string>> = { b3: 'b3File', ext: 'extBroker', crypto: 'cryptoExchange', bank: 'bankFixed' };

function pickSources(script: Script, sources: readonly string[]): void {
    script.plan = [...sources.map((source: string): string => SOURCE_STEPS[source] ?? 'target'), 'target'];
    advance(script, [message('person', sources.length === 0 ? 'Nenhum desses' : sources.join(', '))]);
}

function confirmImport(script: Script): void {
    const saved: ConversationMessage[] = [message('person', 'Adicionar à carteira'), message('vera', 'Salvei na carteira.')];
    if (script.conversation.step === 'b3File') {
        enter(script, 'b3Movement', saved);
        return;
    }
    advance(script, saved);
}

function denyConsent(script: Script): void {
    addPending(script, 'portfolio.cryptoManual', 'Investimentos: cadastrar as criptos à mão');
    advance(script, [
        message('person', 'Não enviar'),
        message('vera', 'Não enviei nada. Descartei o arquivo e anotei para você cadastrar à mão depois.')
    ]);
}

function target(script: Script, choice: string | undefined): void {
    addPending(script, 'portfolio.target', 'Investimentos: definir a carteira-alvo');
    if (choice !== 'later') {
        script.conversation = { ...script.conversation, exitScreen: 'targets' };
    }
    advance(script, [message('person', choice === 'later' ? 'Depois' : 'Definir agora'), message('vera', 'Ok, fica para depois.')]);
}

function chooseModules(script: Script, action: ConversationAction): void {
    const modules: OnboardingConversation['modules'] = { portfolio: action.portfolio === true, spending: action.spending === true };
    script.conversation = { ...script.conversation, modules };
    script.plan = [];
    enter(script, 'sources', [message('person', 'Meus investimentos')]);
}

function skip(script: Script): void {
    say(script, [message('person', 'Continuar depois'), message('vera', 'Tudo bem. Guardei a conversa.')], { status: 'paused' });
}

function resume(script: Script): void {
    script.conversation = { ...script.conversation, status: 'active' };
    enter(script, script.conversation.step, [message('vera', 'Que bom te ver de volta.')]);
}

function text(script: Script, typed: string): void {
    if (typed.includes('ligar gastos')) {
        const modules: OnboardingConversation['modules'] = { ...script.conversation.modules, spending: true };
        say(
            script,
            [
                message('person', typed),
                vera('Liguei Gastos. Quer configurar agora?', {
                    chips: [
                        chip('configure.spending.now', 'Configurar agora', { type: 'CONFIGURE_MODULE', module: 'spending', now: true }),
                        chip('configure.spending.later', 'Mais tarde', { type: 'CONFIGURE_MODULE', module: 'spending', now: false }, true)
                    ]
                })
            ],
            { modules }
        );
        return;
    }
    say(script, [message('person', typed), message('vera', 'Essa pergunta fica para o Perguntar à Vera, depois da configuração.')]);
}

function declineOffer(script: Script): void {
    say(script, [message('person', 'Agora não'), message('vera', 'Descartei o arquivo. Seguimos de onde paramos.')]);
}

type ActionReply = (script: Script, action: ConversationAction) => void;

const ACTION_REPLIES: Readonly<Partial<Record<ConversationAction['type'], ActionReply>>> = {
    CHOOSE_MODULES: chooseModules,
    PICK_SOURCES: (script: Script, action: ConversationAction) => {
        pickSources(script, action.sources ?? []);
    },
    PICK_EXCHANGE: (script: Script, action: ConversationAction) => {
        enter(script, 'cryptoPrint', [message('person', action.exchange === 'selfcustody' ? 'Carteira própria' : 'Binance')]);
    },
    CONFIRM_IMPORT: confirmImport,
    FIX_IMPORT: (script: Script) => {
        say(script, [message('person', 'Tem algo errado'), vera('Descartei essa leitura; nada foi salvo.', { chips: [NO_FILE_CHIP] })]);
    },
    NO_FILE: (script: Script) => {
        advance(script, [message('person', 'Não tenho agora')]);
    },
    CONSENT: denyConsent,
    BANK_FIXED: (script: Script, action: ConversationAction) => {
        advance(script, [message('person', `Título do ${action.issuer ?? ''} cadastrado`), message('vera', 'Anotado.')]);
    },
    TARGET: (script: Script, action: ConversationAction) => {
        target(script, action.choice);
    },
    SKIP: skip,
    RESUME: resume,
    TEXT: (script: Script, action: ConversationAction) => {
        text(script, action.text ?? '');
    },
    CONFIGURE_MODULE: declineOffer,
    GO_DASHBOARD: (script: Script) => {
        say(script, [message('person', 'Ir para o painel')]);
    }
};

function showReview(script: Script, name: string, rows: typeof B3_ROWS, missingCost: boolean = false): void {
    say(script, [
        message('person', name),
        vera('Foi isso que eu vi no arquivo. Confere antes de eu salvar na carteira:', {
            card: reviewCard(rows, missingCost),
            chips: [...REVIEW_CHIPS]
        })
    ]);
}

function askConsent(script: Script, file: SentFile): void {
    say(script, [
        message('person', file.name),
        vera('Para ler esse arquivo, eu envio ele a um modelo de linguagem. Permite o envio deste arquivo?', {
            card: card('consent', { fileName: file.name, resend: { modelConsent: true } }),
            chips: [...CONSENT_CHIPS]
        })
    ]);
}

function offerModule(script: Script, file: SentFile): void {
    say(script, [
        message('person', file.name),
        vera('Esse parece um arquivo de investimentos, e você deixou Investimentos desligado.', {
            chips: [
                chip('enable.portfolio', 'Ligar Investimentos e ler', { type: 'ENABLE_MODULE', module: 'portfolio', fromFile: true }),
                chip('enable.portfolio.skip', 'Agora não', { type: 'CONFIGURE_MODULE', module: 'portfolio', now: false }, true)
            ]
        })
    ]);
}

function receiveB3(script: Script, file: SentFile): void {
    if (file.name.includes('posicao')) {
        say(script, [
            message('person', file.name),
            vera('Esse é o relatório de Posição. Ele serve para conferir, mas não monta a carteira.', { chips: [NO_FILE_CHIP] })
        ]);
        return;
    }
    showReview(script, file.name, B3_ROWS);
}

function receiveAtWelcome(script: Script, file: SentFile): void {
    script.plan = ['target'];
    script.conversation = { ...script.conversation, modules: { portfolio: true, spending: false }, step: 'b3File' };
    showReview(script, file.name, B3_ROWS);
}

function receiveFile(script: Script, file: SentFile): void {
    const { status, step, modules } = script.conversation;
    if (status === 'paused') {
        say(script, [
            message('person', file.name),
            vera('Recebi. Para usar esse arquivo, volto à configuração rapidinho.', {
                chips: [chip('resume', 'Retomar a configuração', { type: 'RESUME' })]
            })
        ]);
        return;
    }
    if (step === 'modules') {
        receiveAtWelcome(script, file);
        return;
    }
    if (!modules.portfolio) {
        receiveOffer(script, file);
        return;
    }
    if (step === 'cryptoPrint') {
        if (file.modelConsent === 'true') {
            showReview(script, 'Permitir este envio', WALLET_ROWS, true);
            return;
        }
        askConsent(script, file);
        return;
    }
    receiveB3(script, file);
}

function receiveOffer(script: Script, file: SentFile): void {
    if (file.enableModule !== 'portfolio') {
        offerModule(script, file);
        return;
    }
    script.plan = ['target'];
    script.conversation = { ...script.conversation, modules: { ...script.conversation.modules, portfolio: true }, step: 'b3File' };
    showReview(script, 'Ligar Investimentos e ler', B3_ROWS);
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

export function mockPortfolioScript(initial: OnboardingConversation = conversation()): PortfolioApi {
    const script: Script = { conversation: initial, plan: [], actions: [], files: [] };
    const handlers: RequestHandler[] = [
        http.get('*/onboarding', () => HttpResponse.json(script.conversation.status === 'done' ? closedState() : onboardingState())),
        http.get('*/onboarding/conversation', () => HttpResponse.json(script.conversation)),
        http.post('*/onboarding/conversation/actions', async ({ request }) => {
            const action: ConversationAction = (await request.json()) as ConversationAction;
            script.actions.push(action);
            ACTION_REPLIES[action.type]?.(script, action);
            return HttpResponse.json(script.conversation);
        }),
        http.post('*/onboarding/conversation/files', async ({ request }) => {
            const file: SentFile = await readFile(request);
            script.files.push(file);
            receiveFile(script, file);
            return HttpResponse.json(script.conversation);
        })
    ];
    server.use(...handlers);
    return { actions: script.actions, files: script.files, current: (): OnboardingConversation => script.conversation };
}
