import { useEffect, useState, type FocusEvent, type ReactElement } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import { ChevronRight, Sparkles } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { BrandLogo } from '@/shared/ui/brand-logo';
import { BrandMark } from '@/shared/ui/brand-mark';
import { activeAreaId, activeNavId, COPILOT_PATH, navAreaItems, type NavArea, type NavItem } from './app-nav';
import { badgeCountOf, NavItemLink, useBadgeCounts, type BadgeCounts } from './nav-links';
import { useCopilotAvailable } from './use-copilot';

const ROW: string = 'relative flex h-10 w-full items-center gap-3 rounded-control px-3 text-sm font-medium transition-colors';

const COPILOT_IDLE: string = 'border-accent/40 text-accent hover:bg-accent-tint';

const COPILOT_ACTIVE: string = 'border-accent bg-accent text-accent-contrast';

interface RailState {
    readonly expanded: boolean;
    readonly openArea: string | null;
    readonly expand: () => void;
    readonly collapse: () => void;
    readonly openFlyout: (areaId: string | null) => void;
}

interface RailMemory {
    readonly path: string | null;
    readonly area: string | null;
}

function useRailState(pathname: string): RailState {
    const [memory, setMemory] = useState<RailMemory>({ path: null, area: null });
    const expanded: boolean = memory.path === pathname;
    const collapse = (): void => {
        setMemory({ path: null, area: null });
    };
    useEffect((): (() => void) => {
        const onKey = (event: globalThis.KeyboardEvent): void => {
            if (event.key === 'Escape') {
                setMemory({ path: null, area: null });
            }
        };
        window.addEventListener('keydown', onKey);
        return (): void => {
            window.removeEventListener('keydown', onKey);
        };
    }, []);
    return {
        expanded,
        openArea: expanded ? memory.area : null,
        expand: (): void => {
            setMemory((current: RailMemory): RailMemory => (current.path === pathname ? current : { path: pathname, area: null }));
        },
        collapse,
        openFlyout: (areaId: string | null): void => {
            setMemory({ path: pathname, area: areaId });
        }
    };
}

function RowLabel({ text, expanded }: { readonly text: string; readonly expanded: boolean }): ReactElement {
    return <span className={cn('truncate', !expanded && 'sr-only')}>{text}</span>;
}

interface CopilotProps {
    readonly expanded: boolean;
    readonly active: boolean;
    readonly onHover: () => void;
}

function RailCopilot({ expanded, active, onHover }: CopilotProps): ReactElement {
    const { t }: UseTranslationResponse<'common', undefined> = useTranslation();
    return (
        <Link
            to={COPILOT_PATH}
            onMouseEnter={onHover}
            onFocus={onHover}
            className={cn(ROW, 'border font-semibold', active ? COPILOT_ACTIVE : COPILOT_IDLE)}
        >
            <Sparkles className="size-4 shrink-0" aria-hidden="true" />
            <RowLabel text={t('navCopilot')} expanded={expanded} />
        </Link>
    );
}

interface FlyoutProps {
    readonly area: NavArea;
    readonly activeItem: string | null;
    readonly counts: BadgeCounts;
}

function RailFlyout({ area, activeItem, counts }: FlyoutProps): ReactElement {
    const { t }: UseTranslationResponse<'common', undefined> = useTranslation();
    return (
        <section
            aria-labelledby={`rail-flyout-${area.id}`}
            className="absolute inset-y-0 left-full flex w-60 flex-col gap-0.5 overflow-y-auto border-r border-border bg-surface px-3 py-5 shadow-popover"
        >
            <p id={`rail-flyout-${area.id}`} className="mb-2 px-2.5 text-[11px] font-bold tracking-[0.08em] text-content-muted uppercase">
                {t(area.labelKey)}
            </p>
            {area.items.map((item: NavItem): ReactElement => (
                <NavItemLink key={item.id} item={item} active={item.id === activeItem} count={badgeCountOf(item, counts)} />
            ))}
        </section>
    );
}

interface AreaRowProps {
    readonly area: NavArea;
    readonly active: boolean;
    readonly expanded: boolean;
    readonly pending: boolean;
    readonly open: boolean;
    readonly onHover: () => void;
}

function RailAreaRow({ area, active, expanded, pending, open, onHover }: AreaRowProps): ReactElement {
    const { t }: UseTranslationResponse<'common', undefined> = useTranslation();
    return (
        <Link
            to={area.to}
            onMouseEnter={onHover}
            onFocus={onHover}
            aria-expanded={area.items.length > 0 ? open : undefined}
            activeOptions={{ exact: true }}
            className={cn(
                ROW,
                active ? 'bg-accent-soft font-semibold text-content' : 'text-content-muted hover:bg-accent-tint hover:text-content'
            )}
        >
            <area.icon className={cn('size-4 shrink-0', active && 'text-accent')} aria-hidden="true" />
            {pending ? <span aria-hidden="true" className="absolute top-2 left-6 size-2 rounded-full bg-caution" /> : null}
            <RowLabel text={t(area.labelKey)} expanded={expanded} />
            {area.items.length > 0 && expanded ? <ChevronRight className="ml-auto size-4 shrink-0" aria-hidden="true" /> : null}
        </Link>
    );
}

interface AreaListProps {
    readonly areas: readonly NavArea[];
    readonly rail: RailState;
    readonly pathname: string;
    readonly counts: BadgeCounts;
}

function RailAreaList({ areas, rail, pathname, counts }: AreaListProps): ReactElement {
    const activeArea: string | null = activeAreaId(pathname, areas);
    const activeItem: string | null = activeNavId(pathname, navAreaItems(areas));
    return (
        <ul className="flex flex-col gap-1">
            {areas.map((area: NavArea): ReactElement => (
                <li key={area.id}>
                    <RailAreaRow
                        area={area}
                        active={area.id === activeArea}
                        expanded={rail.expanded}
                        pending={area.items.some((item: NavItem): boolean => badgeCountOf(item, counts) > 0)}
                        open={rail.openArea === area.id}
                        onHover={(): void => {
                            rail.openFlyout(area.items.length > 0 ? area.id : null);
                        }}
                    />
                    {rail.openArea === area.id ? <RailFlyout area={area} activeItem={activeItem} counts={counts} /> : null}
                </li>
            ))}
        </ul>
    );
}

interface RailBodyProps {
    readonly areas: readonly NavArea[];
    readonly rail: RailState;
    readonly pathname: string;
}

function RailBody({ areas, rail, pathname }: RailBodyProps): ReactElement {
    const { t }: UseTranslationResponse<'common', undefined> = useTranslation();
    const copilot: boolean = useCopilotAvailable();
    const counts: BadgeCounts = useBadgeCounts(navAreaItems(areas));
    const grouped: readonly NavArea[] = areas.filter((area: NavArea): boolean => area.items.length > 0);
    const single: readonly NavArea[] = areas.filter((area: NavArea): boolean => area.items.length === 0);
    return (
        <>
            <div className="flex h-9 items-center px-1.5">{rail.expanded ? <BrandLogo /> : <BrandMark size={28} />}</div>
            {copilot ? (
                <RailCopilot
                    expanded={rail.expanded}
                    active={pathname === COPILOT_PATH}
                    onHover={(): void => {
                        rail.openFlyout(null);
                    }}
                />
            ) : null}
            {copilot ? <hr className="border-border" /> : null}
            <nav aria-label={t('navLabel')} className="flex flex-col gap-3">
                <RailAreaList areas={grouped} rail={rail} pathname={pathname} counts={counts} />
                {single.length > 0 ? <hr className="border-border" /> : null}
                <RailAreaList areas={single} rail={rail} pathname={pathname} counts={counts} />
            </nav>
        </>
    );
}

export interface NavRailProps {
    readonly areas: readonly NavArea[];
}

export function NavRail({ areas }: NavRailProps): ReactElement {
    const pathname: string = useRouterState({ select: (state): string => state.location.pathname });
    const rail: RailState = useRailState(pathname);
    const onBlur = (event: FocusEvent<HTMLDivElement>): void => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
            rail.collapse();
        }
    };
    return (
        <aside className="sticky top-0 z-40 hidden h-dvh min-[861px]:block">
            {/* eslint-disable-next-line sonar/S6848 -- hover and focus only widen the rail; every action inside is a native link or button */}
            <div
                onMouseEnter={rail.expand}
                onMouseLeave={rail.collapse}
                onFocus={rail.expand}
                onBlur={onBlur}
                className={cn(
                    'absolute inset-y-0 left-0 flex flex-col gap-4 border-r border-border bg-surface px-2 py-4 motion-safe:transition-[width] motion-safe:duration-150',
                    rail.expanded ? 'w-[220px] shadow-popover' : 'w-14'
                )}
            >
                <RailBody areas={areas} rail={rail} pathname={pathname} />
            </div>
        </aside>
    );
}
