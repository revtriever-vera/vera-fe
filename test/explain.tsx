import type { ReactElement } from 'react';
import type { RenderResult } from '@testing-library/react';
import { StudyExplain } from '@/features/study/components/study-explain';
import { ExplainSlotContext, type ExplainSlots } from '@/shared/lib/explain/explain-slot';
import { renderWithProviders } from './render';

const SLOTS: ExplainSlots = { Explain: StudyExplain };

export function renderWithExplain(ui: ReactElement): RenderResult {
    return renderWithProviders(<ExplainSlotContext value={SLOTS}>{ui}</ExplainSlotContext>);
}
