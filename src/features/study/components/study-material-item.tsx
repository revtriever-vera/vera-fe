import type { ReactElement } from 'react';
import { ExternalLink } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { buttonVariants } from '@/shared/ui/button';
import type { StudyMaterial } from '../types';

export interface StudyMaterialItemProps {
    readonly material: StudyMaterial;
    readonly onOpenSource?: () => void;
}

export function StudyMaterialItem({ material, onOpenSource }: StudyMaterialItemProps): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    const label: string = t(`read.${material.format}.${material.source}`);
    return (
        <article className="flex flex-col gap-1">
            <p className="text-xs font-semibold text-content-muted">{t(`sources.${material.source}`)}</p>
            <h3 className="text-sm font-semibold text-pretty text-content">{material.title}</h3>
            <p className="text-sm text-pretty text-content-muted">{material.summary}</p>
            <a
                href={material.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t('material.newTab', { label })}
                className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'mt-2 self-start')}
                onClick={onOpenSource}
            >
                {label}
                <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
            </a>
        </article>
    );
}
