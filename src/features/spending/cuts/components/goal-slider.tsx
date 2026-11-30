import type { ChangeEvent, ReactElement } from 'react';
import { Minus, Plus } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { formatRateBps } from '../../lib/format-bps';

export const MIN_GOAL_PERCENT: number = 5;
export const MAX_GOAL_PERCENT: number = 60;
const BPS_PER_PERCENT: number = 100;
const MIN_GOAL_BPS: number = MIN_GOAL_PERCENT * BPS_PER_PERCENT;
const MAX_GOAL_BPS: number = MAX_GOAL_PERCENT * BPS_PER_PERCENT;

const STEP_BUTTON: string =
    'grid size-9 shrink-0 place-items-center rounded-control border border-border bg-surface text-content transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:bg-surface';

export interface GoalSliderProps {
    readonly valueBps: number;
    readonly onChange: (bps: number) => void;
    readonly describedBy?: string;
}

function clampBps(bps: number): number {
    return Math.min(MAX_GOAL_BPS, Math.max(MIN_GOAL_BPS, bps));
}

function GoalStepper({ valueBps, onChange }: Omit<GoalSliderProps, 'describedBy'>): ReactElement {
    const { t }: UseTranslationResponse<'spendingCuts', undefined> = useTranslation('spendingCuts');
    const locale: SupportedLocale = useLocale();
    return (
        <div className="flex shrink-0 items-center justify-center gap-1">
            <button
                type="button"
                aria-label={t('goal.decrease')}
                aria-disabled={valueBps <= MIN_GOAL_BPS}
                className={STEP_BUTTON}
                onClick={(): void => {
                    onChange(clampBps(valueBps - BPS_PER_PERCENT));
                }}
            >
                <Minus className="size-4" aria-hidden="true" />
            </button>
            <output aria-hidden="true" className="numeric min-w-15 text-center text-2xl font-extrabold text-accent-strong">
                {formatRateBps(valueBps, locale)}
            </output>
            <button
                type="button"
                aria-label={t('goal.increase')}
                aria-disabled={valueBps >= MAX_GOAL_BPS}
                className={STEP_BUTTON}
                onClick={(): void => {
                    onChange(clampBps(valueBps + BPS_PER_PERCENT));
                }}
            >
                <Plus className="size-4" aria-hidden="true" />
            </button>
        </div>
    );
}

export function GoalSlider({ valueBps, onChange, describedBy }: GoalSliderProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingCuts', undefined> = useTranslation('spendingCuts');
    const locale: SupportedLocale = useLocale();
    const change = (event: ChangeEvent<HTMLInputElement>): void => {
        onChange(Number(event.target.value) * BPS_PER_PERCENT);
    };
    return (
        <div className="flex flex-col items-stretch gap-3 min-[480px]:flex-row min-[480px]:items-center min-[480px]:gap-4">
            <GoalStepper valueBps={valueBps} onChange={onChange} />
            <input
                type="range"
                min={MIN_GOAL_PERCENT}
                max={MAX_GOAL_PERCENT}
                step={1}
                value={valueBps / BPS_PER_PERCENT}
                aria-label={t('goal.sliderLabel')}
                aria-valuetext={t('goal.valueText', { percent: formatRateBps(valueBps, locale) })}
                aria-describedby={describedBy}
                onChange={change}
                className="h-6 w-full min-w-0 flex-1 cursor-pointer accent-accent-strong"
            />
        </div>
    );
}
