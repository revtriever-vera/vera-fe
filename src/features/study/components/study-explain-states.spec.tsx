import { afterEach, describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { i18n } from '@/shared/lib/i18n';
import { studyCatalog, studyMaterials } from '../../../../test/fixtures/study';
import { server } from '../../../../test/msw/server';
import { renderWithProviders } from '../../../../test/render';
import { StudyExplain } from './study-explain';

function recordPaths(): string[] {
    const paths: string[] = [];
    server.events.on('request:start', ({ request }: { request: Request }): void => {
        paths.push(new URL(request.url).pathname);
    });
    return paths;
}

function problem(status: number): Response {
    return HttpResponse.json({ type: 'x', title: 'x', status, detail: 'x', requestId: null }, { status });
}

afterEach(async () => {
    server.events.removeAllListeners();
    await i18n.changeLanguage('pt-BR');
});

describe('StudyExplain: estados', () => {
    it.each([404, 500])('com a rota respondendo %i não mostra Entenda', async (status: number) => {
        const paths: string[] = recordPaths();
        server.use(http.get('*/study/materials', () => problem(status)));
        renderWithProviders(<StudyExplain topic={{ trigger: 'fgc_over_limit', classKey: null }} point="fgc_alert" />);

        await waitFor(() => {
            expect(paths).toContain('/study/materials');
        });
        expect(screen.queryByRole('button', { name: /Entenda/ })).not.toBeInTheDocument();
    });

    it('sem material para o gatilho não mostra Entenda', async () => {
        const paths: string[] = recordPaths();
        renderWithProviders(<StudyExplain topic={{ trigger: 'goal_behind', classKey: null }} point="goal_behind" />);

        await waitFor(() => {
            expect(paths).toContain('/study/materials');
        });
        expect(screen.queryByRole('button', { name: /Entenda/ })).not.toBeInTheDocument();
    });

    it('vários Entenda na tela fazem uma consulta só e nenhuma chamada de IA', async () => {
        const paths: string[] = recordPaths();
        server.use(http.get('*/study/materials', () => HttpResponse.json(studyMaterials(studyCatalog()))));
        const user: UserEvent = userEvent.setup();
        renderWithProviders(
            <>
                <StudyExplain topic={{ trigger: 'fgc_over_limit', classKey: null }} point="fgc_alert" />
                <StudyExplain topic={{ trigger: 'goal_behind', classKey: null }} point="goal_behind" />
            </>
        );
        const buttons: HTMLElement[] = await screen.findAllByRole('button', { name: /^Entenda/ });
        await user.click(buttons[0] as HTMLElement);
        await screen.findByRole('dialog');

        expect(paths).toEqual(['/study/materials']);
    });

    it('na conta em inglês diz que o conteúdo da fonte está em português', async () => {
        await i18n.changeLanguage('en');
        server.use(http.get('*/study/materials', () => HttpResponse.json(studyMaterials(studyCatalog()))));
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<StudyExplain topic={{ trigger: 'fgc_over_limit', classKey: null }} point="fgc_alert" />);

        await user.click(await screen.findByRole('button', { name: /^Understand/ }));
        const panel: HTMLElement = await screen.findByRole('dialog', { name: 'Study material' });

        expect(within(panel).getByText('The source content is in Portuguese.')).toBeInTheDocument();
        expect(within(panel).getByRole('link', { name: 'Read on the B3 site (opens in a new tab)' })).toBeInTheDocument();
    });
});
