import type { ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import * as Popover from '@radix-ui/react-popover';
import { BookOpen } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { track } from '@/shared/lib/analytics';
import { cn } from '@/shared/lib/cn';
import type { ExplainPoint, ExplainProps, ExplainTone } from '@/shared/lib/explain/explain-topic.types';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { buttonVariants } from '@/shared/ui/button';
import { useStudyMaterials } from '../api/use-study-materials.query';
import { pickMaterials } from '../lib/pick-materials';
import type { StudyMaterial, StudyMaterialsResponse } from '../types';
import { StudyMaterialItem } from './study-material-item';

const TONES: Readonly<Record<ExplainTone, string>> = {
    neutral: 'text-content-muted hover:bg-surface-muted',
    caution: 'text-caution hover:bg-caution/10',
    accent: 'text-accent-strong hover:bg-accent/10'
};

const CONTENT: string =
    'z-50 flex max-h-[min(28rem,calc(100dvh-6rem))] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-card border border-border bg-surface shadow-popover outline-none';

interface PanelProps {
    readonly materials: readonly StudyMaterial[];
    readonly point: ExplainPoint;
}

function ExplainPanel({ materials, point }: PanelProps): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    const locale: SupportedLocale = useLocale();
    const foreign: boolean = materials.some((material: StudyMaterial): boolean => material.contentLocale !== locale);
    return (
        <Popover.Content align="end" sideOffset={6} collisionPadding={16} aria-label={t('explain.panelLabel')} className={CONTENT}>
            <ul className="m-0 flex list-none flex-col divide-y divide-border overflow-y-auto overscroll-contain p-0">
                {materials.map((material: StudyMaterial): ReactElement => (
                    <li key={material.id} className="p-4">
                        <StudyMaterialItem
                            material={material}
                            onOpenSource={(): void => {
                                track('study_source_opened', { point, materialId: material.id });
                            }}
                        />
                    </li>
                ))}
            </ul>
            {foreign ? (
                <p className="m-0 border-t border-border bg-surface-muted px-4 py-2.5 text-xs text-content-muted">
                    {t('material.contentInPortuguese')}
                </p>
            ) : null}
        </Popover.Content>
    );
}

export function StudyExplain({ topic, point, tone = 'neutral' }: ExplainProps): ReactElement | null {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    const query: UseQueryResult<StudyMaterialsResponse> = useStudyMaterials();
    const materials: readonly StudyMaterial[] = query.data === undefined ? [] : pickMaterials(query.data.items, topic);
    const first: StudyMaterial | undefined = materials[0];
    if (first === undefined) {
        return null;
    }
    return (
        <Popover.Root
            onOpenChange={(open: boolean): void => {
                if (open) {
                    track('study_explain_opened', { point, materialId: first.id });
                }
            }}
        >
            <Popover.Trigger
                aria-label={t('explain.label', { title: first.title })}
                className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'shrink-0 shadow-none', TONES[tone])}
            >
                <BookOpen aria-hidden="true" className="size-3.5" />
                {t('explain.action')}
            </Popover.Trigger>
            <Popover.Portal>
                <ExplainPanel materials={materials} point={point} />
            </Popover.Portal>
        </Popover.Root>
    );
}
