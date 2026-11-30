import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Alert } from '@/shared/ui/alert';
import { useClassLabel, type ClassLabel } from '../../lib/use-class-label';
import { unknownClassTitleKey, type UnknownClassTitleKey } from '../lib/unknown-class-title-key';
import type { ContributionUnknownClass, ContributionWarning } from '../types';
import { MY_TARGETS_ANCHOR } from './my-targets-card';

export interface ContributionWarningsProps {
    readonly warnings: readonly ContributionWarning[];
    readonly unknownClasses?: readonly ContributionUnknownClass[];
}

function TargetsNot100Warning(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    return (
        <Alert
            tone="caution"
            title={t('warnings.classTargetsNot100.title')}
            detail={t('warnings.classTargetsNot100.detail')}
            action={
                <a href={`#${MY_TARGETS_ANCHOR}`} className="underline-offset-2 hover:underline">
                    {t('warnings.classTargetsNot100.action')}
                </a>
            }
        />
    );
}

function UnknownClassWarning({ item }: { readonly item: ContributionUnknownClass }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const label: ClassLabel = useClassLabel();
    const titleKey: UnknownClassTitleKey = unknownClassTitleKey(item.reasons);
    return (
        <Alert
            tone="caution"
            title={t(titleKey, { name: label(item.systemKey, item.name), count: item.holdings })}
            detail={t('warnings.unknownClass.detail')}
        />
    );
}

export function ContributionWarnings({ warnings, unknownClasses = [] }: ContributionWarningsProps): ReactElement | null {
    const targetsNot100: boolean = warnings.includes('class_targets_not_100');
    if (!targetsNot100 && unknownClasses.length === 0) {
        return null;
    }
    return (
        <div className="flex flex-col gap-3">
            {targetsNot100 ? <TargetsNot100Warning /> : null}
            {unknownClasses.map((item: ContributionUnknownClass): ReactElement => (
                <UnknownClassWarning key={item.classId} item={item} />
            ))}
        </div>
    );
}
