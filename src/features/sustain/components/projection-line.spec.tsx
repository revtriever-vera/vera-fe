import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { Sustain, SustainProjection } from '../types';
import { readySustain, sustainProjection } from '../../../../test/fixtures/sustain';
import { server } from '../../../../test/msw/server';
import { renderSummaries } from '../../../../test/render-summaries';
import { SustainCard } from './sustain-card';

const TITLE: string = 'Seu dinheiro te sustenta?';
const BACK_TO_DETECTED: RegExp = /^Voltar ao detectado: R\$\s1\.500$/;
const DISCLAIMER: string =
    'Estimativa em dinheiro de hoje, com 4% ao ano acima da inflação. Não é promessa de rendimento nem recomendação.';

interface FakeApi {
    readonly simulated: string[];
    readonly saved: (number | null)[];
}

function simulatedProjection(minor: number): SustainProjection {
    return sustainProjection({ year: 2048, months: 255, contribution: { monthlyMinor: minor, source: 'simulated', months: null } });
}

function installApi(initial: SustainProjection): FakeApi {
    const api: FakeApi = { simulated: [], saved: [] };
    let current: SustainProjection = initial;
    server.use(
        http.get('*/sustain', ({ request }): Response => {
            const minor: string | null = new URL(request.url).searchParams.get('contributionMinor');
            if (minor !== null) {
                api.simulated.push(minor);
                return HttpResponse.json(readySustain({ projection: simulatedProjection(Number(minor)) }));
            }
            return HttpResponse.json(readySustain({ projection: current }));
        }),
        http.patch('*/sustain/settings', async ({ request }): Promise<Response> => {
            const body: { monthlyContributionMinor: number | null } = (await request.json()) as { monthlyContributionMinor: number | null };
            api.saved.push(body.monthlyContributionMinor);
            const informed: number | null = body.monthlyContributionMinor;
            current =
                informed === null
                    ? sustainProjection()
                    : sustainProjection({
                          year: 2048,
                          informedMonthlyMinor: informed,
                          contribution: { monthlyMinor: informed, source: 'informed', months: null }
                      });
            return HttpResponse.json(body);
        })
    );
    return api;
}

async function renderCard(
    projection: SustainProjection,
    role: 'owner' | 'viewer' = 'owner'
): Promise<{ api: FakeApi; region: HTMLElement }> {
    const api: FakeApi = installApi(projection);
    renderSummaries(<SustainCard screen="portfolio" />, { identity: { role } });
    const region: HTMLElement = await screen.findByRole('region', { name: TITLE });
    return { api, region };
}

async function typeContribution(user: UserEvent, region: HTMLElement, label: string, text: string): Promise<void> {
    const input: HTMLElement = within(region).getByLabelText(label);
    await user.clear(input);
    await user.type(input, text);
}

describe('projeção do sustento: estados', () => {
    it('no ritmo detectado mostra o ano, a origem e o aviso', async () => {
        const { region } = await renderCard(sustainProjection());

        expect(within(region).getByText('No ritmo de R$ 1.500 por mês, cobrem 100% em 2055.')).toBeInTheDocument();
        expect(within(region).getByText('pelo seu histórico de compras')).toBeInTheDocument();
        expect(within(region).getByText(DISCLAIMER)).toBeInTheDocument();
        expect(within(region).getByRole('button', { name: 'Testar outro aporte' })).toBeInTheDocument();
    });

    it('pelas saídas dos gastos diz a origem', async () => {
        const { region } = await renderCard(
            sustainProjection({ contribution: { monthlyMinor: 80000, source: 'spending_transfers', months: 3 } })
        );

        expect(within(region).getByText('pelas saídas para investimento nos seus gastos')).toBeInTheDocument();
    });

    it('quando já paga os gastos não pede aporte', async () => {
        const { region } = await renderCard(sustainProjection({ state: 'already', year: null, months: 0 }));

        expect(within(region).getByText('Seus investimentos já pagam seus gastos, pela regra dos 4%.')).toBeInTheDocument();
        expect(within(region).queryByRole('textbox')).not.toBeInTheDocument();
        expect(within(region).getByText(DISCLAIMER)).toBeInTheDocument();
    });

    it('além de 50 anos põe o campo à vista', async () => {
        const { region } = await renderCard(sustainProjection({ state: 'beyond_horizon', year: null, months: null }));

        expect(within(region).getByText('Nesse ritmo de R$ 1.500 por mês, só em mais de 50 anos.')).toBeInTheDocument();
        expect(within(region).getByLabelText('Quanto você investe por mês?')).toBeInTheDocument();
    });

    it('sem aporte pergunta quanto a pessoa investe', async () => {
        const { region } = await renderCard(
            sustainProjection({
                year: 2061,
                contribution: { monthlyMinor: 0, source: 'none', months: null },
                detected: { monthlyMinor: 0, source: 'none', months: null, excludedCount: 0 }
            })
        );

        expect(within(region).getByText('Sem aportes novos, cobrem 100% em 2061.')).toBeInTheDocument();
        expect(within(region).getByLabelText('Quanto você investe por mês?')).toHaveValue('');
    });

    it('contra uma API sem o bloco da projeção o cartão segue sem a quarta frase', async () => {
        const legacy: Omit<Sustain, 'projection'> & { projection?: SustainProjection } = readySustain();
        delete legacy.projection;
        server.use(http.get('*/sustain', (): Response => HttpResponse.json(legacy)));
        renderSummaries(<SustainCard screen="portfolio" />);

        const region: HTMLElement = await screen.findByRole('region', { name: TITLE });
        expect(within(region).getByText('Seus investimentos já sustentam 17% dos seus gastos.')).toBeInTheDocument();
        expect(within(region).queryByText(DISCLAIMER)).not.toBeInTheDocument();
    });
});

describe('projeção do sustento: testar e guardar o aporte', () => {
    it('testar outro valor muda o ano sem gravar, e guardar grava', async () => {
        const user: UserEvent = userEvent.setup();
        const { api, region } = await renderCard(sustainProjection());
        await user.click(within(region).getByRole('button', { name: 'Testar outro aporte' }));
        expect(within(region).getByLabelText('Aporte por mês')).toHaveFocus();
        await typeContribution(user, region, 'Aporte por mês', '3000');

        expect(await within(region).findByText('No ritmo de R$ 3.000 por mês, cobrem 100% em 2048.')).toBeInTheDocument();
        expect(within(region).getByText('valor em teste, ainda não guardado')).toBeInTheDocument();
        expect(api.simulated).toEqual(['300000']);
        expect(api.saved).toEqual([]);

        await user.click(within(region).getByRole('button', { name: 'Guardar' }));
        expect(await within(region).findByText('valor que você informou')).toBeInTheDocument();
        expect(api.saved).toEqual([300000]);
        expect(await screen.findByText('Aporte guardado.')).toBeInTheDocument();
    });

    it('voltar ao detectado limpa o valor guardado', async () => {
        const user: UserEvent = userEvent.setup();
        const { api, region } = await renderCard(
            sustainProjection({ informedMonthlyMinor: 300000, contribution: { monthlyMinor: 300000, source: 'informed', months: null } })
        );
        await user.click(within(region).getByRole('button', { name: BACK_TO_DETECTED }));

        await waitFor(() => {
            expect(api.saved).toEqual([null]);
        });
        expect(await within(region).findByText('pelo seu histórico de compras')).toBeInTheDocument();
        expect(await screen.findByText('Voltei ao aporte detectado.')).toBeInTheDocument();
    });

    it('voltar ao detectado desfaz um teste sem gravar', async () => {
        const user: UserEvent = userEvent.setup();
        const { api, region } = await renderCard(sustainProjection());
        await user.click(within(region).getByRole('button', { name: 'Testar outro aporte' }));
        await typeContribution(user, region, 'Aporte por mês', '3000');
        await within(region).findByText('No ritmo de R$ 3.000 por mês, cobrem 100% em 2048.');
        await user.click(within(region).getByRole('button', { name: BACK_TO_DETECTED }));

        expect(within(region).getByText('No ritmo de R$ 1.500 por mês, cobrem 100% em 2055.')).toBeInTheDocument();
        expect(within(region).getByLabelText('Aporte por mês')).toHaveValue('1.500,00');
        expect(api.saved).toEqual([]);
    });

    it('acima do limite avisa e não consulta', async () => {
        const user: UserEvent = userEvent.setup();
        const { api, region } = await renderCard(sustainProjection({ state: 'beyond_horizon', year: null, months: null }));
        await typeContribution(user, region, 'Quanto você investe por mês?', '2000000');

        expect(await within(region).findByText('Use um valor até R$ 1.000.000,00.')).toBeInTheDocument();
        expect(within(region).queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument();
        expect(api.simulated).toEqual([]);
    });
});

describe('projeção do sustento: leitura e falhas', () => {
    it('o papel Leitura testa valores e não vê Guardar', async () => {
        const user: UserEvent = userEvent.setup();
        const { api, region } = await renderCard(sustainProjection(), 'viewer');
        await user.click(within(region).getByRole('button', { name: 'Testar outro aporte' }));
        await typeContribution(user, region, 'Aporte por mês', '3000');

        expect(await within(region).findByText('No ritmo de R$ 3.000 por mês, cobrem 100% em 2048.')).toBeInTheDocument();
        expect(within(region).queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument();
        expect(api.saved).toEqual([]);
    });

    it('o papel Leitura volta ao detectado sem gravar quando outra pessoa guardou um valor', async () => {
        const user: UserEvent = userEvent.setup();
        const { api, region } = await renderCard(
            sustainProjection({ informedMonthlyMinor: 300000, contribution: { monthlyMinor: 300000, source: 'informed', months: null } }),
            'viewer'
        );
        await user.click(within(region).getByRole('button', { name: BACK_TO_DETECTED }));

        expect(await within(region).findByText('valor em teste')).toBeInTheDocument();
        expect(api.simulated).toEqual(['150000']);
        expect(api.saved).toEqual([]);
    });

    it('uma falha ao guardar diz o que fazer e mantém o valor em teste', async () => {
        const user: UserEvent = userEvent.setup();
        const { region } = await renderCard(sustainProjection());
        server.use(
            http.patch('*/sustain/settings', (): Response =>
                HttpResponse.json({ type: 'core.internal', title: 'Error', status: 500, detail: 'x', requestId: 'r' }, { status: 500 })
            )
        );
        await user.click(within(region).getByRole('button', { name: 'Testar outro aporte' }));
        await typeContribution(user, region, 'Aporte por mês', '3000');
        await user.click(within(region).getByRole('button', { name: 'Guardar' }));

        expect(await screen.findByText('Não consegui guardar o aporte. Tente de novo em instantes.')).toBeInTheDocument();
        expect(within(region).getByLabelText('Aporte por mês')).toHaveValue('3.000,00');
    });
});

describe('projeção do sustento: ver a conta', () => {
    it('explica a projeção com os valores do cartão e termina no aviso', async () => {
        const user: UserEvent = userEvent.setup();
        const { region } = await renderCard(sustainProjection());
        await user.click(within(region).getByRole('button', { name: 'Ver a conta' }));
        const dialog: HTMLElement = await screen.findByRole('dialog', { name: 'A conta do sustento' });

        expect(within(dialog).getByText('Ano em que cobrem 100%')).toBeInTheDocument();
        expect(within(dialog).getByText('Aporte por mês (pelo seu histórico de compras)')).toBeInTheDocument();
        expect(within(dialog).getByText('R$ 1.500,00')).toBeInTheDocument();
        expect(within(dialog).getByText('Alvo: 12 meses de gastos ÷ 4%')).toBeInTheDocument();
        expect(within(dialog).getByText('R$ 2.070.000,00')).toBeInTheDocument();
        expect(within(dialog).getByText('4% ao ano')).toBeInTheDocument();
        expect(within(dialog).getByText('2055')).toBeInTheDocument();
        expect(within(dialog).getByText(DISCLAIMER)).toBeInTheDocument();
    });
});

describe('projeção do sustento: ano na conta', () => {
    it.each([
        [sustainProjection({ state: 'beyond_horizon', year: null, months: null }), 'Mais de 50 anos'],
        [sustainProjection({ state: 'already', year: null, months: 0 }), 'Já chegou']
    ])('diz o ano quando não há um ano exato', async (projection: SustainProjection, year: string) => {
        const user: UserEvent = userEvent.setup();
        const { region } = await renderCard(projection);
        await user.click(within(region).getByRole('button', { name: 'Ver a conta' }));

        expect(within(await screen.findByRole('dialog', { name: 'A conta do sustento' })).getByText(year)).toBeInTheDocument();
    });

    it('quando o teste não calcula, avisa e mantém o ano anterior', async () => {
        const user: UserEvent = userEvent.setup();
        const { region } = await renderCard(sustainProjection());
        server.use(
            http.get('*/sustain', (): Response =>
                HttpResponse.json({ type: 'core.internal', title: 'Error', status: 500, detail: 'x', requestId: 'r' }, { status: 500 })
            )
        );
        await user.click(within(region).getByRole('button', { name: 'Testar outro aporte' }));
        await typeContribution(user, region, 'Aporte por mês', '3000');

        expect(await within(region).findByText('Não consegui calcular esse valor agora. Tente de novo em instantes.')).toBeInTheDocument();
        expect(within(region).getByText('No ritmo de R$ 1.500 por mês, cobrem 100% em 2055.')).toBeInTheDocument();
    });
});
