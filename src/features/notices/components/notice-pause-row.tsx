import type { ReactElement } from 'react';
import { CirclePause } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatDayMonth } from '@/shared/lib/billing/billing-dates';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Button } from '@/shared/ui/button';
import { useNoticePause, type NoticePauseControls } from '../lib/use-notice-pause';

export interface NoticePauseRowProps {
    readonly pausedUntil: string | null;
}

export function NoticePauseRow({ pausedUntil }: NoticePauseRowProps): ReactElement {
    const { t }: UseTranslationResponse<'notices', undefined> = useTranslation('notices');
    const locale: SupportedLocale = useLocale();
    const controls: NoticePauseControls = useNoticePause();
    const paused: boolean = pausedUntil !== null;
    return (
        <div
            className={cn(
                'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-card border p-3',
                paused ? 'border-caution/30 bg-caution/10' : 'border-transparent p-0'
            )}
        >
            <output className="flex items-center gap-2 text-sm font-medium text-content empty:hidden">
                {pausedUntil === null ? null : (
                    <>
                        <CirclePause className="size-4 shrink-0 text-caution" aria-hidden="true" />
                        {t('pause.until', { date: formatDayMonth(pausedUntil, locale) })}
                    </>
                )}
            </output>
            <Button variant="secondary" size="md" loading={controls.busy} onClick={paused ? controls.resume : controls.pause}>
                {paused ? t('pause.resume') : t('pause.action')}
            </Button>
        </div>
    );
}
