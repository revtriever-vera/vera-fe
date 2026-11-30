import { useState, type ReactElement, type ReactNode } from 'react';
import type { NavArea } from './app-nav';
import { StudyExplain } from '@/features/study/components/study-explain';
import { ExplainSlotContext, type ExplainSlots } from '@/shared/lib/explain/explain-slot';
import { PageHeaderSlotContext } from '@/shared/lib/page-header/page-header-slot';
import { useMediaQuery } from '@/shared/lib/use-media-query';
import { EndorsementSeal } from '@/shared/ui/endorsement-seal';
import { AppTopBar } from './app-top-bar';
import { AssistantMount } from './assistant-mount';
import { NavRail } from './nav-rail';

const DESKTOP_QUERY: string = '(min-width: 861px)';

const EXPLAIN_SLOTS: ExplainSlots = { Explain: StudyExplain };

export interface AppShellProps {
    readonly areas: readonly NavArea[];
    readonly children: ReactNode;
}

export function AppShell({ areas, children }: AppShellProps): ReactElement {
    const desktop: boolean = useMediaQuery(DESKTOP_QUERY);
    const [title, setTitle] = useState<HTMLElement | null>(null);
    const [actions, setActions] = useState<HTMLElement | null>(null);
    return (
        <ExplainSlotContext value={EXPLAIN_SLOTS}>
            <PageHeaderSlotContext value={{ title, actions: desktop ? actions : null }}>
                <div className="min-h-dvh bg-canvas min-[861px]:grid min-[861px]:grid-cols-[56px_minmax(0,1fr)]">
                    <NavRail areas={areas} />
                    <div className="min-w-0 min-[861px]:flex min-[861px]:h-dvh min-[861px]:flex-col">
                        <AppTopBar areas={areas} desktop={desktop} titleRef={setTitle} actionsRef={setActions} />
                        <div className="relative min-w-0 min-[861px]:min-h-0 min-[861px]:flex-1 min-[861px]:overflow-y-auto">
                            {children}
                            <EndorsementSeal className="px-page-x py-6" />
                        </div>
                    </div>
                    <AssistantMount />
                </div>
            </PageHeaderSlotContext>
        </ExplainSlotContext>
    );
}
