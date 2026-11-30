import { useId, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { InfoHint } from '@/shared/ui/info-hint';
import type { StudyMaterial } from '../types';
import { LearnMaterial } from './learn-material';

export interface LearnFocusProps {
    readonly material: StudyMaterial;
}

export function LearnFocus({ material }: LearnFocusProps): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    const headingId: string = useId();
    return (
        <section
            aria-labelledby={headingId}
            className="flex flex-col gap-3 rounded-card border border-accent bg-surface shadow-card p-4 sm:p-5"
        >
            <div className="flex items-center gap-1.5">
                <h2 id={headingId} className="text-xs font-bold tracking-[0.05em] text-accent-strong uppercase">
                    {t('learn.focusTitle')}
                </h2>
                <InfoHint title={t('learn.focusTitle')} text={t('learn.focusInfo')} />
            </div>
            <LearnMaterial material={material} point="learn_focus" titleAs="h3" />
        </section>
    );
}
