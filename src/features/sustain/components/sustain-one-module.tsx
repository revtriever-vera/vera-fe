import type { ReactElement, ReactNode } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { formatMonthName } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import type { SustainModule } from '../lib/sustain-module';
import { formatWholeMoney } from '../lib/sustain-view';
import type { Sustain } from '../types';
import { SustainIncomeLine } from './sustain-income-line';

const MONTH_LENGTH: number = 7;
const HEADLINE_CLASS: string = 'text-xl font-extrabold tracking-tight text-balance';

export interface SustainOneModuleProps {
    readonly sustain: Sustain;
    readonly module: SustainModule;
    readonly action: ReactNode;
}

function ModuleInvite({ text, action }: { readonly text: string; readonly action: ReactNode }): ReactElement {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    const { canEdit } = useRole();
    return (
        <div className="flex flex-col items-start gap-3">
            <p className="text-sm text-content-muted text-pretty">{text}</p>
            {canEdit ? action : <p className="text-sm font-semibold text-content-muted">{t('module.askOwner')}</p>}
        </div>
    );
}

function OnlyPortfolio({ sustain, action }: Omit<SustainOneModuleProps, 'module'>): ReactElement {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    const locale: SupportedLocale = useLocale();
    const income: string = formatWholeMoney(sustain.sustainable?.monthlyMinor ?? 0, sustain.currency, locale);
    return (
        <div className="flex flex-col gap-3">
            <p className={HEADLINE_CLASS}>{t('module.sustains', { income })}</p>
            <SustainIncomeLine income={sustain.income} currency={sustain.currency} />
            <ModuleInvite text={t('module.spendingInvite')} action={action} />
        </div>
    );
}

function TargetHeadline({ sustain }: { readonly sustain: Sustain }): ReactElement {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    const locale: SupportedLocale = useLocale();
    if (sustain.target === null) {
        const month: string = formatMonthName((sustain.spending?.availableOn ?? '').slice(0, MONTH_LENGTH), locale);
        return <p className="text-base font-semibold text-pretty">{t('module.closedMonth', { month })}</p>;
    }
    const expense: string = formatWholeMoney(sustain.spending?.averageMinor ?? 0, sustain.currency, locale);
    const target: string = formatWholeMoney(sustain.target.totalMinor, sustain.currency, locale);
    return <p className={HEADLINE_CLASS}>{t('module.target', { expense, target })}</p>;
}

function OnlySpending({ sustain, action }: Omit<SustainOneModuleProps, 'module'>): ReactElement {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    return (
        <div className="flex flex-col gap-3">
            <TargetHeadline sustain={sustain} />
            <ModuleInvite text={t('module.portfolioInvite')} action={action} />
        </div>
    );
}

export function SustainOneModule({ sustain, module, action }: SustainOneModuleProps): ReactElement {
    if (module === 'spending') {
        return <OnlyPortfolio sustain={sustain} action={action} />;
    }
    return <OnlySpending sustain={sustain} action={action} />;
}
