import type { ReactElement, ReactNode } from 'react';
import type { NavArea } from './app-nav';
import { StudyExplain } from '@/features/study/components/study-explain';
import { ExplainSlotContext, type ExplainSlots } from '@/shared/lib/explain/explain-slot';
import { useMediaQuery } from '@/shared/lib/use-media-query';
import { EndorsementSeal } from '@/shared/ui/endorsement-seal';
import { AssistantMount } from './assistant-mount';
import { MobileTopBar } from './mobile-top-bar';
import { NoticesBell } from './notices-bell';
import { NavRail } from './nav-rail';
import { UserMenu } from './user-menu';

const DESKTOP_QUERY: string = '(min-width: 861px)';

const EXPLAIN_SLOTS: ExplainSlots = { Explain: StudyExplain };

export interface AppShellProps {
    readonly areas: readonly NavArea[];
    readonly children: ReactNode;
}

export function AppShell({ areas, children }: AppShellProps): ReactElement {
    const desktop: boolean = useMediaQuery(DESKTOP_QUERY);
    return (
        <ExplainSlotContext value={EXPLAIN_SLOTS}>
            <div className="min-h-dvh bg-canvas min-[861px]:grid min-[861px]:grid-cols-[56px_minmax(0,1fr)]">
                <NavRail areas={areas} />
                <MobileTopBar areas={areas} notices={desktop ? null : <NoticesBell />} />
                <div className="min-w-0 min-[861px]:h-dvh min-[861px]:overflow-y-auto">
                    <div className="hidden items-center justify-end gap-1 px-page-x pt-3 min-[861px]:flex">
                        {desktop ? <NoticesBell /> : null}
                        <UserMenu />
                    </div>
                    {children}
                    <EndorsementSeal className="px-page-x py-6" />
                </div>
                <AssistantMount />
            </div>
        </ExplainSlotContext>
    );
}
