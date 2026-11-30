import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { PageHeaderSlotContext } from '@/shared/lib/page-header/page-header-slot';
import { PageHeader } from './page-header';

function slot(): HTMLElement {
    const element: HTMLElement = document.createElement('div');
    document.body.append(element);
    return element;
}

describe('PageHeader', () => {
    it('renders the title and the actions in place without a top bar', () => {
        render(<PageHeader title="Visão geral" actions={<button type="button">Filtro</button>} />);

        expect(screen.getByRole('heading', { name: 'Visão geral', level: 1 })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Filtro' })).toBeInTheDocument();
    });

    it('moves the title and the actions into the top bar slots', () => {
        const title: HTMLElement = slot();
        const actions: HTMLElement = slot();
        render(
            <PageHeaderSlotContext value={{ title, actions }}>
                <PageHeader title="Visão geral" actions={<button type="button">Filtro</button>} />
            </PageHeaderSlotContext>
        );

        expect(within(title).getByRole('heading', { name: 'Visão geral', level: 1 })).toBeInTheDocument();
        expect(within(actions).getByRole('button', { name: 'Filtro' })).toBeInTheDocument();
    });

    it('keeps the actions in the page when the bar has no room for them', () => {
        const title: HTMLElement = slot();
        const { container } = render(
            <PageHeaderSlotContext value={{ title, actions: null }}>
                <PageHeader title="Visão geral" actions={<button type="button">Filtro</button>} />
            </PageHeaderSlotContext>
        );

        expect(within(title).getByRole('heading', { name: 'Visão geral' })).toBeInTheDocument();
        expect(within(container).getByRole('button', { name: 'Filtro' })).toBeInTheDocument();
    });
});
