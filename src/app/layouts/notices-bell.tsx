import { useEffect, useId, useRef, useState, type ReactElement, type RefObject } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { Bell } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { SetupNoticeItems } from '@/features/onboarding/components/setup-notice-items';
import { useSetupNotices, type SetupNotices } from '@/features/onboarding/lib/use-setup-notices';
import type { ScriptPending } from '@/features/onboarding/types';

const MAX_BADGE: number = 9;

const TRIGGER: string =
    'relative grid size-11 shrink-0 place-items-center rounded-full text-content-muted transition-colors hover:bg-surface-muted hover:text-content data-[state=open]:bg-accent-tint data-[state=open]:text-content';
const CONTENT: string =
    'z-50 flex max-h-[min(32rem,calc(100dvh-6rem))] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-card border border-border bg-surface shadow-popover outline-none';

function CountBadge({ count }: { readonly count: number }): ReactElement | null {
    const { t }: UseTranslationResponse<'common', undefined> = useTranslation();
    if (count === 0) {
        return null;
    }
    return (
        <span
            aria-hidden="true"
            className="numeric absolute top-1 right-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent-strong px-1 text-2xs leading-none font-bold text-accent-contrast ring-2 ring-surface"
        >
            {count > MAX_BADGE ? t('noticesBadgeMany') : count}
        </span>
    );
}

function triggerLabel(t: UseTranslationResponse<'common', undefined>['t'], count: number): string {
    return count === 0 ? t('openNotices') : t('openNoticesCount', { count });
}

interface PanelProps {
    readonly notices: SetupNotices;
    readonly onClose: () => void;
}

function useFocusWhenListShrinks(headingRef: RefObject<HTMLHeadingElement | null>, size: number): void {
    const lastSize: RefObject<number> = useRef<number>(size);
    useEffect((): void => {
        const shrank: boolean = size < lastSize.current;
        lastSize.current = size;
        const panel: HTMLElement | null | undefined = headingRef.current?.parentElement;
        if (shrank && panel !== null && panel !== undefined && !panel.contains(document.activeElement)) {
            headingRef.current?.focus();
        }
    }, [headingRef, size]);
}

interface ResolveFeedbackProps {
    readonly resolved: ScriptPending | null;
    readonly failed: boolean;
}

function ResolveFeedback({ resolved, failed }: ResolveFeedbackProps): ReactElement {
    const { t }: UseTranslationResponse<'common', undefined> = useTranslation();
    return (
        <>
            <output className="block empty:hidden">
                {resolved === null || failed ? null : (
                    <p className="m-0 border-t border-border bg-surface-muted px-3 py-2.5 text-xs text-content-muted">
                        {t('noticesResolved', { item: resolved.label })}
                    </p>
                )}
            </output>
            <div role="alert" className="empty:hidden">
                {failed ? (
                    <p className="m-0 border-t border-border bg-critical/10 px-3 py-2.5 text-xs text-content">
                        {t('noticesResolveFailed')}
                    </p>
                ) : null}
            </div>
        </>
    );
}

function NoticesPanel({ notices, onClose }: PanelProps): ReactElement {
    const { t }: UseTranslationResponse<'common', undefined> = useTranslation();
    const headingId: string = useId();
    const headingRef: RefObject<HTMLHeadingElement | null> = useRef<HTMLHeadingElement>(null);
    const [resolved, setResolved] = useState<ScriptPending | null>(null);
    useFocusWhenListShrinks(headingRef, notices.pending.length);
    const onResolved = (item: ScriptPending): void => {
        setResolved(item);
        headingRef.current?.focus();
    };
    return (
        <Popover.Content align="end" sideOffset={6} collisionPadding={16} aria-labelledby={headingId} className={CONTENT}>
            <h2
                ref={headingRef}
                id={headingId}
                tabIndex={-1}
                className="m-0 border-b border-border px-3 py-2.5 text-sm font-bold text-content focus-visible:-outline-offset-2"
            >
                {t('notices')}
            </h2>
            {notices.count === 0 ? (
                <p className="m-0 px-3 py-6 text-center text-sm text-content-muted">{t('noticesEmpty')}</p>
            ) : (
                <ul className="m-0 list-none overflow-y-auto overscroll-contain p-0">
                    <SetupNoticeItems notices={notices} onNavigate={onClose} onResolved={onResolved} />
                </ul>
            )}
            <ResolveFeedback resolved={resolved} failed={notices.resolving.failed} />
        </Popover.Content>
    );
}

export function NoticesBell(): ReactElement {
    const { t }: UseTranslationResponse<'common', undefined> = useTranslation();
    const notices: SetupNotices = useSetupNotices();
    const [open, setOpen] = useState<boolean>(false);
    return (
        <Popover.Root
            open={open}
            onOpenChange={(next: boolean): void => {
                setOpen(next);
                if (next) {
                    notices.resolving.reset();
                    notices.refresh();
                }
            }}
        >
            <Popover.Trigger aria-label={triggerLabel(t, notices.count)} className={TRIGGER}>
                <Bell className="size-5" aria-hidden="true" />
                <CountBadge count={notices.count} />
            </Popover.Trigger>
            <Popover.Portal>
                <NoticesPanel
                    notices={notices}
                    onClose={(): void => {
                        setOpen(false);
                    }}
                />
            </Popover.Portal>
        </Popover.Root>
    );
}
