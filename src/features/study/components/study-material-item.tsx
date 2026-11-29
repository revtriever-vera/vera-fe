import { useId, type ReactElement } from 'react';
import { ExternalLink } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { buttonVariants } from '@/shared/ui/button';
import type { StudyMaterial } from '../types';

export type MaterialTitleTag = 'h2' | 'h3' | 'h4';

export interface StudyMaterialItemProps {
    readonly material: StudyMaterial;
    readonly onOpenSource?: () => void;
    readonly titleAs?: MaterialTitleTag;
    readonly languageNote?: boolean;
}

export function StudyMaterialItem({
    material,
    onOpenSource,
    titleAs: Title = 'h3',
    languageNote = false
}: StudyMaterialItemProps): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    const label: string = t(`read.${material.format}.${material.source}`);
    const titleId: string = useId();
    return (
        <article className="flex flex-col gap-1">
            <p className="text-xs font-semibold text-content-muted">{t(`sources.${material.source}`)}</p>
            <Title id={titleId} className="max-w-prose text-sm font-semibold text-pretty text-content">
                {material.title}
            </Title>
            <p className="max-w-prose text-sm text-pretty text-content-muted">{material.summary}</p>
            {languageNote ? <p className="text-xs text-content-muted">{t('material.contentInPortuguese')}</p> : null}
            <a
                href={material.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t('material.newTab', { label })}
                aria-describedby={titleId}
                className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'mt-2 self-start')}
                onClick={onOpenSource}
            >
                {label}
                <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
            </a>
        </article>
    );
}
