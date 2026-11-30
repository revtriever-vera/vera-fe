import { act, screen, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

export const MAIN_NAV: string = 'Navegação principal';

export async function openNavArea(user: UserEvent, area: string): Promise<HTMLElement> {
    const nav: HTMLElement = await screen.findByRole('navigation', { name: MAIN_NAV });
    await user.unhover(nav);
    await user.hover(within(nav).getAllByRole('link', { name: area })[0] as HTMLElement);
    return screen.getByRole('region', { name: area });
}

export async function goToNavPage(user: UserEvent, area: string, page: string): Promise<void> {
    const flyout: HTMLElement = await openNavArea(user, area);
    act((): void => {
        within(flyout).getByRole('link', { name: page }).focus();
    });
    await user.keyboard('{Enter}');
}

export async function currentNavPages(user: UserEvent, area: string): Promise<string[]> {
    const flyout: HTMLElement = await openNavArea(user, area);
    return within(flyout)
        .getAllByRole('link')
        .filter((link: HTMLElement): boolean => link.getAttribute('aria-current') === 'page')
        .map((link: HTMLElement): string => link.textContent ?? '');
}
