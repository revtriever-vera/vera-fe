import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { http, HttpResponse } from 'msw';
import { track } from '@/shared/lib/analytics';
import { i18n } from '@/shared/lib/i18n';
import type { CutSuggestion, CutsResponse } from '@/features/spending/types';
import { sessionIdentity } from '../../../../../test/fixtures/auth';
import { emptyCuts, canonicalCuts } from '../../../../../test/fixtures/spending';
import { installCutsApi, noIncomeCuts, type CutsApi } from '../../../../../test/helpers/cuts-api';
import { server } from '../../../../../test/msw/server';
import { renderRouterAt } from '../../../../../test/router';

vi.mock('@/shared/lib/analytics', () => ({ track: vi.fn() }));

const PATH: string = '/spending/cuts?month=2026-09';
const SPACES: RegExp = /\s/g;

function viewedCalls(): unknown[][] {
    return vi.mocked(track).mock.calls.filter((call: unknown[]): boolean => call[0] === 'spending_cuts_viewed');
}

function text(element: Element | null): string {
    return (element?.textContent ?? '').replace(SPACES, ' ');
}

async function openPage(path: string = PATH): Promise<{ user: UserEvent; router: AnyRouter }> {
    const user: UserEvent = userEvent.setup();
    const router: AnyRouter = renderRouterAt(path, { signedIn: true });
    await screen.findByRole('slider', { name: 'Meta de economia' });
    return { user, router };
}

function cutRows(): HTMLElement[] {
    return within(screen.getByRole('list', { name: 'Categorias com corte' })).getAllByRole('listitem');
}

function result(): string {
    const slider: HTMLElement = screen.getByRole('slider', { name: 'Meta de economia' });
    return text(document.getElementById(slider.getAttribute('aria-describedby') ?? ''));
}

beforeEach(() => {
    vi.mocked(track).mockClear();
});

afterEach(async () => {
    await i18n.changeLanguage('pt-BR');
});

describe('CutsPage: meta de 20%', () => {
    it('título, frase do resultado e só as categorias com corte, em ordem, sem mandar goalBps', async () => {
        const api: CutsApi = installCutsApi();
        await openPage();

        expect(await screen.findByRole('heading', { name: 'Onde cortar', level: 1 })).toBeInTheDocument();
        await waitFor(() => {
            expect(result()).toBe('Guardar 20% = R$ 5.600 por mês · em setembro você guardou R$ 3.360 (12%) · faltam R$ 2.240');
        });
        expect(screen.getByRole('heading', { name: 'Limites para outubro' })).toBeInTheDocument();
        const rows: HTMLElement[] = cutRows();
        expect(rows).toHaveLength(6);
        expect(text(rows[0] ?? null)).toBe('Compras−R$ 721até R$ 1.629');
        expect(text(rows[5] ?? null)).toContain('Assinaturas');
        expect(screen.queryByRole('table')).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /sem corte/ })).not.toBeInTheDocument();
        expect(api.requests.every((query: URLSearchParams): boolean => !query.has('goalBps'))).toBe(true);
    });

    it('o foco numa categoria mostra o mês, a média, o limite e quanto subiu', async () => {
        installCutsApi();
        await openPage();

        act(() => {
            screen.getByRole('button', { name: /^Compras/ }).focus();
        });

        const tip: HTMLElement = (await screen.findAllByRole('tooltip'))[0] as HTMLElement;
        expect(text(tip)).toContain('Em setembroR$ 2.350');
        expect(text(tip)).toContain('Sua média de 3 mesesR$ 1.600');
        expect(text(tip)).toContain('Limite em outubroR$ 1.629 (−R$ 721)');
        expect(text(tip)).toContain('Subiu 47% sobre a sua média.');
    });

    it('categoria com corte abaixo de R$ 1 fica no grupo sem corte, recolhido', async () => {
        const base: CutsResponse = canonicalCuts('goal20');
        const [first, ...rest] = base.suggestions;
        const tiny: CutSuggestion = { ...(first as CutSuggestion), cutMinor: 50 };
        installCutsApi({ override: { ...base, suggestions: [...rest, tiny] } });
        const { user } = await openPage();

        expect(cutRows()).toHaveLength(5);
        const toggle: HTMLElement = screen.getByRole('button', { name: '1 categoria sem corte' });
        expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await user.click(toggle);

        const restList: HTMLElement = screen.getByRole('list', { name: 'Categorias sem corte' });
        expect(text(within(restList).getByRole('listitem'))).toBe('ComprasR$ 2.350');
    });

    it('avisa o que ficou sem categoria numa linha e leva à lista filtrada', async () => {
        installCutsApi();
        await openPage();

        expect(text(screen.getByText(/sem categoria ficaram fora da conta/))).toBe('R$ 800 sem categoria ficaram fora da conta.');
        expect(screen.getByRole('link', { name: 'Categorizar' })).toHaveAttribute(
            'href',
            '/spending/transactions?month=2026-09&uncategorized=true'
        );
    });

    it('sem valor sem categoria, não mostra o aviso', async () => {
        installCutsApi({ override: { ...canonicalCuts('goal20'), uncategorizedMinor: 0 } });
        await openPage();

        expect(screen.queryByRole('link', { name: 'Categorizar' })).not.toBeInTheDocument();
    });

    it('envia spending_cuts_viewed uma vez, com o status', async () => {
        installCutsApi();
        await openPage();

        await waitFor(() => {
            expect(viewedCalls()).toEqual([['spending_cuts_viewed', { status: 'cut_suggested' }]]);
        });
    });
});

describe('CutsPage: mês', () => {
    it('as setas trocam o mês na URL e pedem o mês novo', async () => {
        const api: CutsApi = installCutsApi();
        const { user, router } = await openPage();

        await user.click(screen.getByRole('button', { name: 'Mês anterior' }));

        await waitFor(() => {
            expect(router.state.location.search).toEqual({ month: '2026-08' });
        });
        await waitFor(() => {
            expect(api.requests.at(-1)?.get('month')).toBe('2026-08');
        });
    });

    it('no mês em andamento, não avança e marca o mês', async () => {
        installCutsApi({ override: { ...canonicalCuts('goal20'), isPartial: true } });
        await openPage();

        expect(screen.getByRole('button', { name: 'Próximo mês' })).toBeDisabled();
        expect(screen.getByText('mês em andamento')).toBeInTheDocument();
    });
});

describe('CutsPage: situações', () => {
    it('meta de 60%: nem zerando os flexíveis chega, sem lista de limites', async () => {
        installCutsApi({ savedBps: 6000 });
        await openPage();

        expect(
            await screen.findByText(
                'Nem zerando os gastos flexíveis (R$ 11.540) chega aos R$ 13.440 que faltam. Para essa meta, só revendo um gasto fixo ou a renda.',
                { normalizer: (value: string): string => value.replace(SPACES, ' ') }
            )
        ).toBeInTheDocument();
        expect(screen.queryByRole('list', { name: 'Categorias com corte' })).not.toBeInTheDocument();
    });

    it('meta de 35%: cortar o que subiu não basta e a nota diz isso', async () => {
        installCutsApi({ savedBps: 3500 });
        await openPage();

        expect(
            await screen.findByText(
                'Cortar tudo o que subiu (R$ 2.330) não basta para essa meta, então alguns limites ficam abaixo da sua média.',
                { normalizer: (value: string): string => value.replace(SPACES, ' ') }
            )
        ).toBeInTheDocument();
    });

    it('sem renda e com a meta gravada: pede a renda e o botão abre o diálogo da origem', async () => {
        installCutsApi({ override: noIncomeCuts() });
        const user: UserEvent = userEvent.setup();
        renderRouterAt(PATH, { signedIn: true });

        expect(
            await screen.findByText(
                'Sua meta é guardar 20% da renda. Sem renda registrada neste mês, ainda não dá para calcular quanto. Informe a renda para ver o valor.'
            )
        ).toBeInTheDocument();
        expect(screen.queryByRole('slider')).not.toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Definir a renda' }));

        expect(await screen.findByRole('radiogroup', { name: 'Origem da renda' })).toBeInTheDocument();
    });

    it('sem renda e sem meta: só pede a renda', async () => {
        installCutsApi({ override: emptyCuts('2026-09', { status: 'no_income', goal: { bps: 0, minor: 0, simulated: false } }) });
        renderRouterAt(PATH, { signedIn: true });

        expect(await screen.findByText('Sem renda registrada neste mês, não dá para calcular a meta.')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Definir a renda' })).toBeInTheDocument();
    });

    it('sem dados: mostra o estado vazio com a troca de mês', async () => {
        installCutsApi({ override: emptyCuts('2026-09') });
        renderRouterAt(PATH, { signedIn: true });

        expect(await screen.findByRole('heading', { name: 'Nenhum gasto por aqui ainda' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Mês anterior' })).toBeInTheDocument();
        expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    });

    it('falha ao carregar mostra o alerta', async () => {
        installCutsApi();
        server.use(
            http.get('*/spending/cuts', () =>
                HttpResponse.json({ type: 'x', title: 'x', status: 500, detail: 'detalhe técnico', requestId: null }, { status: 500 })
            )
        );
        renderRouterAt(PATH, { signedIn: true });

        expect(await screen.findByText('Não foi possível carregar a sugestão de cortes')).toBeInTheDocument();
    });

    it('em inglês, traduz a tela e usa o formato da moeda', async () => {
        installCutsApi();
        renderRouterAt(PATH, { signedIn: true });
        server.use(http.get('*/auth/me', () => HttpResponse.json(sessionIdentity({ locale: 'en' }))));

        expect(await screen.findByRole('heading', { name: 'Limits for October' })).toBeInTheDocument();
        expect(screen.getByRole('slider', { name: 'Savings goal' })).toHaveAttribute('aria-valuetext', '20% of income');
        expect(screen.getByText('R$2,240 to go')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Categorize' })).toBeInTheDocument();
    });
});
