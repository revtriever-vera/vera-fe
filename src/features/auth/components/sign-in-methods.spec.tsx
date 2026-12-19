import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import type { ReactElement } from 'react';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { SessionProvider } from '@/app/providers/session-provider';
import { tokenStore } from '@/shared/lib/api/token-store';
import { i18n } from '@/shared/lib/i18n';
import { codeCooldown, loginCodeSent, loginSession, problem, sessionIdentity } from '../../../../test/fixtures/auth';
import { server } from '../../../../test/msw/server';
import { renderWithProviders } from '../../../../test/render';
import type { CompletedSignIn } from '../api/complete-sign-in';
import { authErrorMessage } from '../lib/auth-error-message';
import { useEmailLogin, type EmailLogin } from '../lib/use-email-login';
import { useProviderAvailability, type ProviderAvailability } from '../lib/use-provider-availability';
import { useSocialLogin, type SocialLogin } from '../lib/use-social-login';
import { SignInMethods } from './sign-in-methods';

const mocks: { env: Record<string, string>; track: Mock } = vi.hoisted(() => ({
    env: { VITE_API_URL: 'http://localhost:3333', VITE_GOOGLE_CLIENT_ID: '', VITE_FACEBOOK_APP_ID: '' },
    track: vi.fn()
}));

vi.mock('@/shared/config/env', () => ({ env: mocks.env }));
vi.mock('@/shared/lib/analytics', () => ({ track: mocks.track, resetAnalytics: vi.fn(), initAnalytics: vi.fn() }));

const EMAIL: string = 'maria@exemplo.com';

interface CapturedRequest {
    readonly body: unknown;
    readonly language: string | null;
}

function Harness({ onSignedIn }: { readonly onSignedIn: (completed: CompletedSignIn) => void }): ReactElement {
    const providers: ProviderAvailability = useProviderAvailability();
    const login: SocialLogin = useSocialLogin({ onSignedIn });
    const email: EmailLogin = useEmailLogin({ onSignedIn });
    return <SignInMethods providers={providers} login={login} email={email} errorMessage={authErrorMessage} />;
}

function renderMethods(onSignedIn: (completed: CompletedSignIn) => void = vi.fn()): void {
    renderWithProviders(
        <SessionProvider>
            <Harness onSignedIn={onSignedIn} />
        </SessionProvider>
    );
}

function captureCodeRequests(): CapturedRequest[] {
    const requests: CapturedRequest[] = [];
    server.use(
        http.post('*/auth/email/code', async ({ request }): Promise<Response> => {
            requests.push({ body: await request.json(), language: request.headers.get('accept-language') });
            return HttpResponse.json(loginCodeSent(), { status: 202 });
        })
    );
    return requests;
}

interface Gate {
    readonly wait: Promise<void>;
    readonly open: () => void;
}

function gate(): Gate {
    let open: () => void = (): void => undefined;
    const wait: Promise<void> = new Promise<void>((resolve: () => void): void => {
        open = resolve;
    });
    return {
        wait,
        open: (): void => {
            open();
        }
    };
}

function failVerify(type: string, status: number): void {
    server.use(http.post('*/auth/email/verify', (): Response => HttpResponse.json(problem(type, status), { status })));
}

async function requestCode(user: UserEvent, email: string = EMAIL): Promise<void> {
    await user.type(await screen.findByRole('textbox', { name: 'E-mail' }), email);
    await user.click(screen.getByRole('button', { name: 'Continuar com e-mail' }));
    await screen.findByRole('heading', { name: 'Confira o seu e-mail' });
}

beforeEach((): void => {
    server.use(http.get('*/auth/me', (): Response => HttpResponse.json(sessionIdentity({ loginProvider: 'email' }))));
});

afterEach((): void => {
    vi.useRealTimers();
    tokenStore.set(null);
    mocks.track.mockReset();
});

describe('SignInMethods: e-mail step', () => {
    it('offers only the e-mail when no social provider is configured, with no warning', async () => {
        renderMethods();

        expect(await screen.findByRole('textbox', { name: 'E-mail' })).toHaveAttribute('autocomplete', 'email');
        expect(screen.queryByText('ou')).not.toBeInTheDocument();
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('validates the e-mail before asking for a code', async () => {
        const requests: CapturedRequest[] = captureCodeRequests();
        const user: UserEvent = userEvent.setup();
        renderMethods();

        await user.click(await screen.findByRole('button', { name: 'Continuar com e-mail' }));
        expect(await screen.findByText('Digite o seu e-mail.')).toBeInTheDocument();

        await user.type(screen.getByRole('textbox', { name: 'E-mail' }), 'maria@');
        await user.click(screen.getByRole('button', { name: 'Continuar com e-mail' }));
        expect(await screen.findByText('Digite um e-mail válido, como nome@exemplo.com.')).toBeInTheDocument();
        expect(requests).toEqual([]);
    });

    it('asks for the code in the language of the screen and shows where it went', async () => {
        const requests: CapturedRequest[] = captureCodeRequests();
        const user: UserEvent = userEvent.setup();
        renderMethods();

        await requestCode(user, ` ${EMAIL} `);

        expect(requests).toEqual([{ body: { email: EMAIL }, language: 'pt-BR' }]);
        expect(screen.getByText(EMAIL)).toBeInTheDocument();
        await waitFor((): void => {
            expect(screen.getByRole('textbox', { name: 'Código' })).toHaveFocus();
        });
        expect(screen.getByRole('textbox', { name: 'Código' })).toHaveAttribute('autocomplete', 'one-time-code');
        expect(screen.getByRole('textbox', { name: 'Código' })).toHaveAttribute('inputmode', 'numeric');
        expect(mocks.track).toHaveBeenCalledWith('auth_started', { provider: 'email' });
    });

    it('goes back to the e-mail with the address filled in', async () => {
        const user: UserEvent = userEvent.setup();
        renderMethods();
        await requestCode(user);

        await user.click(screen.getByRole('button', { name: 'Trocar e-mail' }));

        const field: HTMLElement = await screen.findByRole('textbox', { name: 'E-mail' });
        expect(field).toHaveValue(EMAIL);
        await waitFor((): void => {
            expect(field).toHaveFocus();
        });
    });

    it('stays on the e-mail and says to wait when there were too many requests', async () => {
        server.use(
            http.post('*/auth/email/code', (): Response => HttpResponse.json(problem('core.too_many_attempts', 429), { status: 429 }))
        );
        const user: UserEvent = userEvent.setup();
        renderMethods();

        await user.type(await screen.findByRole('textbox', { name: 'E-mail' }), EMAIL);
        await user.click(screen.getByRole('button', { name: 'Continuar com e-mail' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Muitas tentativas. Aguarde alguns minutos e tente de novo.');
        expect(screen.getByRole('textbox', { name: 'E-mail' })).toBeInTheDocument();
        expect(mocks.track).toHaveBeenCalledWith('auth_failed', { provider: 'email', code: 'core.too_many_attempts' });
    });
});

describe('SignInMethods: code step', () => {
    it('signs in as soon as the 6 digits are typed', async () => {
        const bodies: unknown[] = [];
        server.use(
            http.post('*/auth/email/verify', async ({ request }): Promise<Response> => {
                bodies.push(await request.json());
                return HttpResponse.json(loginSession({ accessToken: 'access-email', isNewAccount: true }));
            })
        );
        const onSignedIn: Mock = vi.fn();
        const user: UserEvent = userEvent.setup();
        renderMethods(onSignedIn);
        await requestCode(user);

        await user.type(screen.getByRole('textbox', { name: 'Código' }), '123456');

        await waitFor((): void => {
            expect(onSignedIn).toHaveBeenCalledTimes(1);
        });
        expect(bodies).toEqual([{ email: EMAIL, code: '123456' }]);
        expect(tokenStore.get()).toBe('access-email');
        expect(mocks.track).toHaveBeenCalledWith('auth_authenticated', { provider: 'email', isNewAccount: true });
    });

    it('keeps only the digits of a pasted code', async () => {
        const bodies: unknown[] = [];
        server.use(
            http.post('*/auth/email/verify', async ({ request }): Promise<Response> => {
                bodies.push(await request.json());
                return HttpResponse.json(loginSession());
            })
        );
        const user: UserEvent = userEvent.setup();
        renderMethods();
        await requestCode(user);

        await user.click(screen.getByRole('textbox', { name: 'Código' }));
        await user.paste('123 456');

        await waitFor((): void => {
            expect(bodies).toEqual([{ email: EMAIL, code: '123456' }]);
        });
    });

    it('asks for the 6 digits when the code is incomplete', async () => {
        const user: UserEvent = userEvent.setup();
        renderMethods();
        await requestCode(user);

        await user.type(screen.getByRole('textbox', { name: 'Código' }), '123');
        await user.click(screen.getByRole('button', { name: 'Entrar' }));

        expect(await screen.findByText('Digite os 6 números do código.')).toBeInTheDocument();
    });
});

describe('SignInMethods: resend', () => {
    it('waits 60 seconds, then sends a new code and starts the countdown again', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const requests: CapturedRequest[] = captureCodeRequests();
        const user: UserEvent = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
        renderMethods();
        await requestCode(user);

        expect(screen.getByRole('button', { name: 'Reenviar código em 60 s' })).toBeDisabled();
        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(30_000);
        });
        expect(screen.getByRole('button', { name: /Reenviar código em (29|30) s/ })).toBeDisabled();
        await act(async (): Promise<void> => {
            await vi.advanceTimersByTimeAsync(31_000);
        });
        await user.click(screen.getByRole('button', { name: 'Reenviar código' }));

        expect(await screen.findByText('Enviamos um código novo. Use só o último que chegou.')).toBeInTheDocument();
        expect(requests).toHaveLength(2);
        expect(screen.getByRole('button', { name: 'Reenviar código em 60 s' })).toBeDisabled();
    });

    it('restarts the countdown from the seconds the API asks to wait', async () => {
        server.use(http.post('*/auth/email/code', (): Response => HttpResponse.json(codeCooldown(42), { status: 429 })));
        const user: UserEvent = userEvent.setup();
        renderMethods();

        await requestCode(user);

        expect(screen.getByRole('alert')).toHaveTextContent(
            'Já enviamos um código há pouco. Use o que chegou ou peça outro quando a contagem terminar.'
        );
        expect(screen.getByRole('button', { name: 'Reenviar código em 42 s' })).toBeDisabled();
        expect(screen.getByRole('textbox', { name: 'Código' })).toBeInTheDocument();
    });
});

async function resendNow(user: UserEvent): Promise<void> {
    await user.click(screen.getByRole('button', { name: 'Reenviar código' }));
    await screen.findByText('Enviamos um código novo. Use só o último que chegou.');
}

describe('SignInMethods: resend leaves the code field clean', () => {
    beforeEach((): void => {
        server.use(
            http.post('*/auth/email/code', (): Response => HttpResponse.json(loginCodeSent({ resendAfterSeconds: 0 }), { status: 202 }))
        );
    });

    it('does not mark the empty field when the person resends the code', async () => {
        const user: UserEvent = userEvent.setup();
        renderMethods();
        await requestCode(user);

        await resendNow(user);

        expect(screen.queryByText('Digite os 6 números do código.')).not.toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Código' })).not.toHaveAttribute('aria-invalid', 'true');
    });

    it('clears the field error once a new code is sent', async () => {
        const user: UserEvent = userEvent.setup();
        renderMethods();
        await requestCode(user);
        await user.type(screen.getByRole('textbox', { name: 'Código' }), '123');
        await user.click(screen.getByRole('button', { name: 'Entrar' }));
        expect(await screen.findByText('Digite os 6 números do código.')).toBeInTheDocument();

        await resendNow(user);

        expect(screen.queryByText('Digite os 6 números do código.')).not.toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Código' })).not.toHaveAttribute('aria-invalid', 'true');
    });

    it('clears the field error on every new code, not only the first', async () => {
        const user: UserEvent = userEvent.setup();
        renderMethods();
        await requestCode(user);
        await resendNow(user);
        await user.type(screen.getByRole('textbox', { name: 'Código' }), '123');
        await user.click(screen.getByRole('button', { name: 'Entrar' }));
        expect(await screen.findByText('Digite os 6 números do código.')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Reenviar código' }));

        await waitFor((): void => {
            expect(screen.queryByText('Digite os 6 números do código.')).not.toBeInTheDocument();
        });
        expect(screen.getByRole('textbox', { name: 'Código' })).not.toHaveAttribute('aria-invalid', 'true');
    });
});

interface VerifyErrorCase {
    readonly type: string;
    readonly status: number;
    readonly message: string;
}

const VERIFY_ERRORS: readonly VerifyErrorCase[] = [
    { type: 'core.too_many_attempts', status: 429, message: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.' },
    {
        type: 'identity.email_in_use',
        status: 409,
        message:
            'Este e-mail já tem uma conta criada por outro jeito de entrar. Use Trocar e-mail para voltar e entrar como da primeira vez.'
    },
    { type: 'identity.algo_novo', status: 400, message: 'Não foi possível entrar. Tente novamente em instantes.' }
];

describe('SignInMethods: errors of the code', () => {
    it('marks the field when the code is wrong and lets the person try again', async () => {
        failVerify('identity.login_code_invalid', 400);
        const user: UserEvent = userEvent.setup();
        renderMethods();
        await requestCode(user);

        await user.type(screen.getByRole('textbox', { name: 'Código' }), '111111');

        expect(await screen.findByText('Código incorreto. Confira os números no e-mail e tente de novo.')).toBeInTheDocument();
        expect(screen.getByRole('textbox', { name: 'Código' })).toHaveAttribute('aria-invalid', 'true');
        expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled();
        expect(mocks.track).toHaveBeenCalledWith('auth_failed', { provider: 'email', code: 'identity.login_code_invalid' });
    });

    it('says the code is spent and offers to ask for another', async () => {
        failVerify('identity.login_code_spent', 400);
        const user: UserEvent = userEvent.setup();
        renderMethods();
        await requestCode(user);

        await user.type(screen.getByRole('textbox', { name: 'Código' }), '111111');

        expect(await screen.findByRole('alert')).toHaveTextContent('Este código não vale mais. Peça um código novo.');
        expect(screen.queryByRole('textbox', { name: 'Código' })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Entrar' })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Reenviar código/ })).toBeInTheDocument();
    });

    it.each(VERIFY_ERRORS)('shows the message for $type', async ({ type, status, message }: VerifyErrorCase): Promise<void> => {
        failVerify(type, status);
        const user: UserEvent = userEvent.setup();
        renderMethods();
        await requestCode(user);

        await user.type(screen.getByRole('textbox', { name: 'Código' }), '111111');

        expect(await screen.findByRole('alert')).toHaveTextContent(message);
        expect(screen.queryByText('detalhe técnico que não vai para a tela')).not.toBeInTheDocument();
        expect(tokenStore.get()).toBeNull();
    });
});

describe('SignInMethods: English', () => {
    it('asks for the code in English and shows the English copy', async () => {
        await i18n.changeLanguage('en');
        const requests: CapturedRequest[] = captureCodeRequests();
        failVerify('identity.login_code_invalid', 400);
        const user: UserEvent = userEvent.setup();
        renderMethods();

        await user.type(await screen.findByRole('textbox', { name: 'Email' }), EMAIL);
        await user.click(screen.getByRole('button', { name: 'Continue with email' }));
        await screen.findByRole('heading', { name: 'Check your email' });
        await user.type(screen.getByRole('textbox', { name: 'Code' }), '111111');

        expect(await screen.findByText('That code is not right. Check the digits in the email and try again.')).toBeInTheDocument();
        expect(requests[0]?.language).toBe('en');
    });
});

describe('SignInMethods: pending requests', () => {
    it('blocks changing the e-mail while a new code is on its way', async () => {
        const held: Gate = gate();
        let calls: number = 0;
        server.use(
            http.post('*/auth/email/code', async (): Promise<Response> => {
                calls += 1;
                if (calls > 1) {
                    await held.wait;
                }
                return HttpResponse.json(loginCodeSent({ resendAfterSeconds: 0 }), { status: 202 });
            })
        );
        const user: UserEvent = userEvent.setup();
        renderMethods();
        await requestCode(user);

        await user.click(screen.getByRole('button', { name: 'Reenviar código' }));

        expect(await screen.findByRole('button', { name: 'Reenviando o código' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Trocar e-mail' })).toBeDisabled();
        held.open();
        await waitFor((): void => {
            expect(screen.getByRole('button', { name: 'Trocar e-mail' })).toBeEnabled();
        });
    });

    it('blocks resending and changing the e-mail while the code is being checked', async () => {
        const held: Gate = gate();
        server.use(
            http.post('*/auth/email/code', (): Response => HttpResponse.json(loginCodeSent({ resendAfterSeconds: 0 }), { status: 202 })),
            http.post('*/auth/email/verify', async (): Promise<Response> => {
                await held.wait;
                return HttpResponse.json(problem('identity.login_code_invalid', 400), { status: 400 });
            })
        );
        const user: UserEvent = userEvent.setup();
        renderMethods();
        await requestCode(user);

        await user.type(screen.getByRole('textbox', { name: 'Código' }), '111111');

        expect(await screen.findByRole('button', { name: 'Entrando' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Reenviar código' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Trocar e-mail' })).toBeDisabled();
        held.open();
        expect(await screen.findByText('Código incorreto. Confira os números no e-mail e tente de novo.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Reenviar código' })).toBeEnabled();
    });
});

describe('SignInMethods: focus when the code is spent', () => {
    it('moves the focus to the resend button when it can be used', async () => {
        server.use(
            http.post('*/auth/email/code', (): Response => HttpResponse.json(loginCodeSent({ resendAfterSeconds: 0 }), { status: 202 }))
        );
        failVerify('identity.login_code_spent', 400);
        const user: UserEvent = userEvent.setup();
        renderMethods();
        await requestCode(user);

        await user.type(screen.getByRole('textbox', { name: 'Código' }), '111111');

        await waitFor((): void => {
            expect(screen.getByRole('button', { name: 'Reenviar código' })).toHaveFocus();
        });
    });

    it('moves the focus to the message while the countdown runs', async () => {
        failVerify('identity.login_code_spent', 400);
        const user: UserEvent = userEvent.setup();
        renderMethods();
        await requestCode(user);

        await user.type(screen.getByRole('textbox', { name: 'Código' }), '111111');

        const alert: HTMLElement = await screen.findByRole('alert');
        await waitFor((): void => {
            expect(alert.parentElement).toHaveFocus();
        });
    });
});
