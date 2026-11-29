import type { ReactElement } from 'react';
import { track } from '@/shared/lib/analytics';
import type { LearnPoint } from '@/shared/lib/analytics/events';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import type { StudyMaterial } from '../types';
import { StudyMaterialItem, type MaterialTitleTag } from './study-material-item';

export interface LearnMaterialProps {
    readonly material: StudyMaterial;
    readonly point: LearnPoint;
    readonly titleAs: MaterialTitleTag;
}

export function LearnMaterial({ material, point, titleAs }: LearnMaterialProps): ReactElement {
    const locale: SupportedLocale = useLocale();
    return (
        <StudyMaterialItem
            material={material}
            titleAs={titleAs}
            languageNote={material.contentLocale !== locale}
            onOpenSource={(): void => {
                track('study_source_opened', { point, materialId: material.id });
            }}
        />
    );
}
