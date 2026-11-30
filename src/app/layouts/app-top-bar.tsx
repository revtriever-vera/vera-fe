import type { ReactElement } from 'react';
import type { NavArea } from './app-nav';
import { BrandLogo } from '@/shared/ui/brand-logo';
import { MobileMenu } from './mobile-menu';
import { NoticesBell } from './notices-bell';
import { UserMenu } from './user-menu';

export interface AppTopBarProps {
    readonly areas: readonly NavArea[];
    readonly desktop: boolean;
    readonly titleRef: (node: HTMLDivElement | null) => void;
    readonly actionsRef: (node: HTMLDivElement | null) => void;
}

export function AppTopBar({ areas, desktop, titleRef, actionsRef }: AppTopBarProps): ReactElement {
    return (
        <header className="sticky top-0 z-30 flex min-h-top-bar shrink-0 items-center gap-3 bg-surface px-page-x pt-[env(safe-area-inset-top)] shadow-top-bar min-[861px]:pt-0">
            <div ref={titleRef} className="peer flex min-w-0 flex-1 items-center empty:hidden" />
            <span className="hidden min-w-0 flex-1 peer-empty:flex min-[861px]:peer-empty:hidden">
                <BrandLogo />
            </span>
            <div className="ml-auto flex shrink-0 items-center gap-1">
                {desktop ? <div ref={actionsRef} className="flex items-center gap-2 empty:hidden" /> : null}
                <NoticesBell />
                <UserMenu />
                <MobileMenu areas={areas} />
            </div>
        </header>
    );
}
