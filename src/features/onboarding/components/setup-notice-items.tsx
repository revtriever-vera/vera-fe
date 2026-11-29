import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight, ListChecks, Loader2, MessageCircle } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { pendingLinkOf } from '../lib/pending-path';
import { canResolveByHand, type SetupNotices, type SetupResumeNotice } from '../lib/use-setup-notices';
import type { PendingLink, ScriptPending } from '../types';

const ROW: string = 'flex gap-3 border-t border-border px-3 py-3 first:border-t-0';
const ICON: string = 'grid size-8 shrink-0 place-items-center rounded-control';

export interface SetupNoticeItemsProps {
    readonly notices: SetupNotices;
    readonly onNavigate: () => void;
    readonly onResolved: (item: ScriptPending) => void;
}

function ResumeItem({ notice }: { readonly notice: SetupResumeNotice }): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    return (
        <li className="border-t border-border first:border-t-0">
            <button
                type="button"
                onClick={notice.resume}
                disabled={notice.busy}
                aria-busy={notice.busy}
                className="flex w-full gap-3 px-3 py-3 text-start transition-colors hover:bg-accent-tint focus-visible:-outline-offset-2 disabled:cursor-wait"
            >
                <span className={cn(ICON, 'bg-accent text-accent-contrast')}>
                    <MessageCircle className="size-4" aria-hidden="true" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-sm font-semibold text-content">{t('resumeCardHeading', { count: notice.remainingSteps })}</span>
                    <span className="text-xs text-content-muted">{t('noticeResumeHint')}</span>
                </span>
                {notice.busy ? (
                    <Loader2 className="mt-2 size-4 shrink-0 animate-spin text-accent-strong" aria-hidden="true" />
                ) : (
                    <ArrowRight className="mt-2 size-4 shrink-0 text-accent-strong" aria-hidden="true" />
                )}
            </button>
        </li>
    );
}

interface ResolveButtonProps {
    readonly item: ScriptPending;
    readonly busy: boolean;
    readonly locked: boolean;
    readonly onResolve: () => void;
}

function ResolveButton({ item, busy, locked, onResolve }: ResolveButtonProps): ReactElement | null {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    if (!canResolveByHand(item)) {
        return null;
    }
    return (
        <button
            type="button"
            onClick={onResolve}
            aria-disabled={locked}
            aria-busy={busy}
            aria-label={t('noticeMarkResolvedLabel', { item: item.label })}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-content-muted underline-offset-2 hover:text-content hover:underline aria-disabled:cursor-wait aria-disabled:opacity-60"
        >
            {busy ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : null}
            {t('noticeMarkResolved')}
        </button>
    );
}

interface PendingItemProps {
    readonly item: ScriptPending;
    readonly busy: boolean;
    readonly locked: boolean;
    readonly onNavigate: () => void;
    readonly onResolve: () => void;
}

function PendingItem({ item, busy, locked, onNavigate, onResolve }: PendingItemProps): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const link: PendingLink = pendingLinkOf(item.key);
    return (
        <li className={ROW}>
            <span className={cn(ICON, 'bg-accent-soft text-accent-strong')}>
                <ListChecks className="size-4" aria-hidden="true" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="flex flex-col gap-0.5">
                    <span className="text-sm text-content">{item.label}</span>
                    <span className="text-xs text-content-muted">
                        {canResolveByHand(item) ? t('noticePendingHint') : t('noticePendingAutoHint')}
                    </span>
                </span>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
                    <Link
                        to={link.to}
                        search={link.search}
                        onClick={onNavigate}
                        aria-label={t('pendingCardResolveLabel', { item: item.label })}
                        className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent-strong underline-offset-2 hover:underline"
                    >
                        {t('pendingCardResolve')}
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                    <ResolveButton item={item} busy={busy} locked={locked} onResolve={onResolve} />
                </div>
            </div>
        </li>
    );
}

export function SetupNoticeItems({ notices, onNavigate, onResolved }: SetupNoticeItemsProps): ReactElement {
    return (
        <>
            {notices.resume === null ? null : <ResumeItem notice={notices.resume} />}
            {notices.pending.map((item: ScriptPending): ReactElement => (
                <PendingItem
                    key={item.key}
                    item={item}
                    busy={notices.resolving.busyKey === item.key}
                    locked={notices.resolving.busyKey !== null}
                    onNavigate={onNavigate}
                    onResolve={(): void => {
                        notices.resolving.resolve(item, (): void => {
                            onResolved(item);
                        });
                    }}
                />
            ))}
        </>
    );
}
