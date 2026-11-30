import { createContext, type Context } from 'react';

export interface PageHeaderSlots {
    readonly title: HTMLElement | null;
    readonly actions: HTMLElement | null;
}

export const PageHeaderSlotContext: Context<PageHeaderSlots> = createContext<PageHeaderSlots>({ title: null, actions: null });
