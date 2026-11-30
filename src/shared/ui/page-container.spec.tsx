import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PageContainer } from './page-container';

describe('PageContainer', () => {
    it('nasce como div com o respiro da página', () => {
        render(<PageContainer data-testid="page">conteúdo</PageContainer>);

        const page: HTMLElement = screen.getByTestId('page');
        expect(page.tagName).toBe('DIV');
        expect(page).toHaveClass('px-page-x', 'py-page-y', 'gap-section', 'max-w-5xl');
    });

    it('vira o main da tela quando pedido e aceita classes extras', () => {
        render(
            <PageContainer as="main" className="gap-8">
                conteúdo
            </PageContainer>
        );

        const page: HTMLElement = screen.getByRole('main');
        expect(page).toHaveClass('gap-8');
        expect(page).not.toHaveClass('gap-section');
    });
});
