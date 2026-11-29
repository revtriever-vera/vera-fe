import type { ReactElement, ReactNode } from 'react';
import type { NavItem } from './app-nav';
import { StudyExplain } from '@/features/study/components/study-explain';
import { ExplainSlotContext, type ExplainSlots } from '@/shared/lib/explain/explain-slot';
import { useMediaQuery } from '@/shared/lib/use-media-query';
import { EndorsementSeal } from '@/shared/ui/endorsement-seal';
import { AssistantMount } from './assistant-mount';
import { MobileTopBar } from './mobile-top-bar';
import { NoticesBell } from './notices-bell';
import { Sidebar } from './sidebar';
import { UserMenu } from './user-menu';

const DESKTOP_QUERY: string = '(min-width: 861px)';

const EXPLAIN_SLOTS: ExplainSlots = { Explain: StudyExplain };

export interface AppShellProps {
    readonly items: readonly NavItem[];
    readonly topSlot?: ReactNode;
    readonly children: ReactNode;
}

export function AppShell({ items, topSlot, children }: AppShellProps): ReactElement {
    const desktop: boolean = useMediaQuery(DESKTOP_QUERY);
    return (
        <ExplainSlotContext value={EXPLAIN_SLOTS}>
            <div className="min-h-dvh bg-canvas min-[861px]:grid min-[861px]:grid-cols-[248px_minmax(0,1fr)]">
                <Sidebar items={items} topSlot={topSlot} />
                <MobileTopBar items={items} topSlot={topSlot} notices={desktop ? null : <NoticesBell />} />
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
