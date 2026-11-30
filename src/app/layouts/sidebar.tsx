import type { ReactElement } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import { Sparkles } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { BrandLogo } from '@/shared/ui/brand-logo';
import { activeAreaId, activeNavId, COPILOT_PATH, navAreaItems, type NavArea, type NavItem } from './app-nav';
import { badgeCountOf, NavItemLink, useBadgeCounts, type BadgeCounts } from './nav-links';
import { useCopilotAvailable } from './use-copilot';

interface AreaSectionProps {
    readonly area: NavArea;
    readonly activeArea: string | null;
    readonly activeItem: string | null;
    readonly counts: BadgeCounts;
}

function AreaSection({ area, activeArea, activeItem, counts }: AreaSectionProps): ReactElement {
    const { t }: UseTranslationResponse<'common', undefined> = useTranslation();
    if (area.items.length === 0) {
        return (
            <Link
                to={area.to}
                className={cn(
                    'flex min-h-11 items-center gap-2.5 rounded-control px-2.5 py-1.5 font-medium transition-colors hover:bg-accent-tint',
                    area.id === activeArea && 'bg-accent-soft font-semibold'
                )}
            >
                <area.icon className="size-4 text-content-muted" aria-hidden="true" />
                {t(area.labelKey)}
            </Link>
        );
    }
    return (
        <section aria-labelledby={`nav-area-${area.id}`} className="flex flex-col gap-0.5">
            <h6 id={`nav-area-${area.id}`} className="mb-1.5 px-2.5 text-[11px] font-bold tracking-[0.08em] text-content-muted uppercase">
                {t(area.labelKey)}
            </h6>
            {area.items.map((item: NavItem): ReactElement => (
                <NavItemLink key={item.id} item={item} active={item.id === activeItem} count={badgeCountOf(item, counts)} withIcon />
            ))}
        </section>
    );
}

function CopilotLink({ active }: { readonly active: boolean }): ReactElement {
    const { t }: UseTranslationResponse<'common', undefined> = useTranslation();
    return (
        <Link
            to={COPILOT_PATH}
            className={cn(
                'flex min-h-11 items-center gap-2.5 rounded-control border px-3 font-semibold transition-colors',
                active ? 'border-accent bg-accent text-accent-contrast' : 'border-accent/40 text-accent hover:bg-accent-tint'
            )}
        >
            <Sparkles className="size-4" aria-hidden="true" />
            {t('navCopilot')}
        </Link>
    );
}

export interface SidebarContentProps {
    readonly areas: readonly NavArea[];
}

export function SidebarContent({ areas }: SidebarContentProps): ReactElement {
    const { t }: UseTranslationResponse<'common', undefined> = useTranslation();
    const pathname: string = useRouterState({ select: (state): string => state.location.pathname });
    const copilot: boolean = useCopilotAvailable();
    const counts: BadgeCounts = useBadgeCounts(navAreaItems(areas));
    const activeArea: string | null = activeAreaId(pathname, areas);
    const activeItem: string | null = activeNavId(pathname, navAreaItems(areas));
    return (
        <div className="flex h-full flex-col gap-5">
            <div className="px-2">
                <BrandLogo />
            </div>
            {copilot ? <CopilotLink active={pathname === COPILOT_PATH} /> : null}
            <nav aria-label={t('navLabel')} className="flex flex-1 flex-col gap-5 overflow-y-auto">
                {areas.map((area: NavArea): ReactElement => (
                    <AreaSection key={area.id} area={area} activeArea={activeArea} activeItem={activeItem} counts={counts} />
                ))}
            </nav>
        </div>
    );
}
