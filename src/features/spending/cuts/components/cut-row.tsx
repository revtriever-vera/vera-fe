import type { ReactElement } from 'react';
import { Trans } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Badge } from '@/shared/ui/badge';
import { RichBalloon } from '@/shared/ui/tooltip';
import { MINUS_SIGN } from '../../lib/format-bps';
import { useCategoryLabel, type CategoryLabel } from '../../lib/use-category-label';
import type { CutSuggestion, CutsResponse } from '../../types';
import { hasVisibleCut, sharePercent } from '../lib/cut-rows';
import { formatWhole } from '../lib/format-reais';
import { CutTip } from './cut-tip';

export interface CutRowProps {
    readonly suggestion: CutSuggestion;
    readonly cuts: CutsResponse;
    readonly scaleMinor: number;
}

const ROW: string =
    'grid w-full cursor-help grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-2.5 gap-y-2 rounded-control px-2 py-2.5 text-start text-sm hover:bg-surface-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent sm:grid-cols-[minmax(7rem,13rem)_minmax(0,1fr)_6rem_6.5rem] sm:gap-x-4';

function percent(value: number): string {
    return `${String(value)}%`;
}

function CutBar({ suggestion, scaleMinor }: Omit<CutRowProps, 'cuts'>): ReactElement {
    const withCut: boolean = hasVisibleCut(suggestion);
    const kept: number = sharePercent(withCut ? suggestion.limitMinor : suggestion.spentMinor, scaleMinor);
    const spent: number = sharePercent(suggestion.spentMinor, scaleMinor);
    return (
        <span
            aria-hidden="true"
            className="relative col-span-full row-start-2 block h-1.5 rounded-full bg-surface-muted sm:col-span-1 sm:col-start-2 sm:row-start-1"
        >
            <span
                className={cn('absolute inset-y-0 start-0 rounded-full', withCut ? 'bg-content-subtle' : 'bg-border-strong')}
                style={{ width: percent(kept) }}
            />
            {withCut ? (
                <>
                    <span
                        className="absolute inset-y-0 rounded-e-full bg-caution/40"
                        style={{ insetInlineStart: percent(kept), width: percent(Math.max(0, spent - kept)) }}
                    />
                    <span
                        className="absolute -inset-y-1 w-0.5 rounded-full bg-content"
                        style={{ insetInlineStart: `calc(${percent(kept)} - 1px)` }}
                    />
                </>
            ) : null}
        </span>
    );
}

function RowValues({ suggestion }: { readonly suggestion: CutSuggestion }): ReactElement {
    const locale: SupportedLocale = useLocale();
    if (!hasVisibleCut(suggestion)) {
        return (
            <>
                <span />
                <span className="numeric text-end whitespace-nowrap text-content-muted">{formatWhole(suggestion.spentMinor, locale)}</span>
            </>
        );
    }
    return (
        <>
            <span className="justify-self-end">
                <Badge tone="caution">
                    <span className="numeric">{`${MINUS_SIGN}${formatWhole(suggestion.cutMinor, locale)}`}</span>
                </Badge>
            </span>
            <span className="numeric text-end whitespace-nowrap text-content-muted">
                <Trans
                    i18nKey="limits.upTo"
                    ns="spendingCuts"
                    values={{ amount: formatWhole(suggestion.limitMinor, locale) }}
                    components={{ strong: <strong className="font-bold text-content" /> }}
                />
            </span>
        </>
    );
}

export function CutRow({ suggestion, cuts, scaleMinor }: CutRowProps): ReactElement {
    const label: CategoryLabel = useCategoryLabel();
    const name: string = label(suggestion);
    const withCut: boolean = hasVisibleCut(suggestion);
    return (
        <li>
            <RichBalloon content={<CutTip suggestion={suggestion} cuts={cuts} name={name} />}>
                <button type="button" className={ROW}>
                    <span
                        className={cn(
                            'min-w-0 truncate sm:col-start-1',
                            withCut ? 'font-semibold text-content' : 'font-medium text-content-muted'
                        )}
                    >
                        {name}
                    </span>
                    <CutBar suggestion={suggestion} scaleMinor={scaleMinor} />
                    <RowValues suggestion={suggestion} />
                </button>
            </RichBalloon>
        </li>
    );
}
