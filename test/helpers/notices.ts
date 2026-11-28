import { screen } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

export const NOTICES_TRIGGER: RegExp = /^Avisos/;

export async function openNotices(user: UserEvent): Promise<HTMLElement> {
    await user.click(await screen.findByRole('button', { name: NOTICES_TRIGGER }));
    return screen.findByRole('dialog', { name: 'Avisos' });
}
