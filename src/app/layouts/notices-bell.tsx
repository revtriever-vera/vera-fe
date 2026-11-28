import { useEffect, useId, useRef, useState, type ReactElement, type RefObject } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { Bell } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { SetupNoticeItems } from '@/features/onboarding/components/setup-notice-items';
import { useSetupNotices, type SetupNotices } from '@/features/onboarding/lib/use-setup-notices';
import type { ConversationPending } from '@/features/onboarding/types';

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

function UndoLine({ hidden, onUndo }: { readonly hidden: ConversationPending | null; readonly onUndo: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'common', undefined> = useTranslation();
    const undoRef: RefObject<HTMLButtonElement | null> = useRef<HTMLButtonElement>(null);
    useEffect((): void => {
        undoRef.current?.focus();
    }, [hidden]);
    return (
        <output className="block empty:hidden">
            {hidden === null ? null : (
                <p className="m-0 flex flex-wrap items-center justify-between gap-x-3 border-t border-border bg-surface-muted px-3 py-2 text-xs text-content-muted">
                    {t('noticesHidden', { item: hidden.label })}
                    <button
                        ref={undoRef}
                        type="button"
                        onClick={onUndo}
                        className="inline-flex min-h-11 items-center text-sm font-semibold text-accent-strong underline-offset-2 hover:underline"
                    >
                        {t('noticesUndo')}
                    </button>
                </p>
            )}
        </output>
    );
}

function NoticesPanel({ notices, onClose }: PanelProps): ReactElement {
    const { t }: UseTranslationResponse<'common', undefined> = useTranslation();
    const headingId: string = useId();
    const [hidden, setHidden] = useState<ConversationPending | null>(null);
    return (
        <Popover.Content align="end" sideOffset={6} collisionPadding={16} aria-labelledby={headingId} className={CONTENT}>
            <h2 id={headingId} className="m-0 border-b border-border px-3 py-2.5 text-sm font-bold text-content">
                {t('notices')}
            </h2>
            {notices.count === 0 ? (
                <p className="m-0 px-3 py-6 text-center text-sm text-content-muted">{t('noticesEmpty')}</p>
            ) : (
                <ul className="m-0 list-none overflow-y-auto overscroll-contain p-0">
                    <SetupNoticeItems notices={notices} onNavigate={onClose} onResolved={setHidden} />
                </ul>
            )}
            <UndoLine
                hidden={hidden}
                onUndo={(): void => {
                    if (hidden !== null) {
                        notices.restore(hidden.key);
                    }
                    setHidden(null);
                }}
            />
        </Popover.Content>
    );
}

export function NoticesBell(): ReactElement {
    const { t }: UseTranslationResponse<'common', undefined> = useTranslation();
    const notices: SetupNotices = useSetupNotices();
    const [open, setOpen] = useState<boolean>(false);
    return (
        <Popover.Root open={open} onOpenChange={setOpen}>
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
