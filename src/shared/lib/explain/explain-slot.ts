import { createContext, type ComponentType, type Context, type ReactNode } from 'react';
import type { ExplainProps } from './explain-topic.types';

export interface ExplainSlots {
    readonly Explain: ComponentType<ExplainProps>;
}

function NoExplain(): ReactNode {
    return null;
}

export const ExplainSlotContext: Context<ExplainSlots> = createContext<ExplainSlots>({ Explain: NoExplain });
