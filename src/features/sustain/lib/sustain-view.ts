import type { SupportedLocale } from '@/shared/lib/locale';
import { SUSTAIN_SCREEN, type Sustain, type SustainScreen, type SustainState } from '../types';

const BPS_PER_PERCENT: number = 100;
const PERCENT_PER_UNIT: number = 100;

const SCREENS_BY_STATE: Readonly<Partial<Record<SustainState, readonly SustainScreen[]>>> = {
    ready: [SUSTAIN_SCREEN.portfolio, SUSTAIN_SCREEN.spending],
    needs_closed_month: [SUSTAIN_SCREEN.portfolio, SUSTAIN_SCREEN.spending],
    needs_portfolio_data: [SUSTAIN_SCREEN.spending],
    needs_spending_data: [SUSTAIN_SCREEN.portfolio],
    needs_spending_module: [SUSTAIN_SCREEN.portfolio],
    needs_portfolio_module: [SUSTAIN_SCREEN.spending]
};

export function isSustainVisible(state: SustainState, screen: SustainScreen): boolean {
    return SCREENS_BY_STATE[state]?.includes(screen) ?? false;
}

export function hasSample(sustain: Sustain): boolean {
    return sustain.portfolio?.hasSample === true || sustain.spending?.hasSample === true;
}

export function formatFloorPercent(bps: number, locale: SupportedLocale): string {
    const whole: number = Math.floor(bps / BPS_PER_PERCENT);
    return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(whole / PERCENT_PER_UNIT);
}

export function formatRate(bps: number, locale: SupportedLocale): string {
    return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 2 }).format(bps / BPS_PER_PERCENT / PERCENT_PER_UNIT);
}

export function formatWholeMoney(amountMinor: number, currency: string, locale: SupportedLocale): string {
    const exponent: number = new Intl.NumberFormat(locale, { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
    const major: number = Math.floor(amountMinor / 10 ** exponent);
    return new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 }).format(major);
}
