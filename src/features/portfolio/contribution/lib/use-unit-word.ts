import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { unitLabelKey, type UnitLabelKey } from '../../assets/lib/unit-label';

export type UnitWord = (typeGroup: string, count: number) => string;

export type UnitNounKey = 'units.shares' | 'units.units' | 'units.bonds';

const NOUN_KEYS: Readonly<Record<UnitLabelKey, UnitNounKey>> = {
    shares: 'units.shares',
    units: 'units.units',
    bonds: 'units.bonds'
};

export function useUnitWord(): UnitWord {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    return (typeGroup: string, count: number): string => t(NOUN_KEYS[unitLabelKey(typeGroup) ?? 'units'], { count });
}

export function useUnitSingular(): (typeGroup: string) => string {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    return (typeGroup: string): string => t(`unitSingular.${unitLabelKey(typeGroup) ?? 'units'}`);
}
