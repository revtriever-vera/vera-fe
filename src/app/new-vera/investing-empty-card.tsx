import { useId, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Card } from '@/shared/ui/card';

function InvestingEmptyArt(): ReactElement {
    return (
        <svg className="h-auto w-24 shrink-0 min-[900px]:w-32" viewBox="0 0 120 96" aria-hidden="true">
            <ellipse cx="60" cy="89" rx="44" ry="5" fill="var(--color-surface-muted)" />
            <g transform="rotate(-90 50 44)" fill="none" strokeWidth="16">
                <circle cx="50" cy="44" r="27" stroke="var(--color-class-1)" strokeDasharray="99 169.6" />
                <circle cx="50" cy="44" r="27" stroke="var(--color-accent)" strokeDasharray="40 169.6" strokeDashoffset="-102" />
                <circle cx="50" cy="44" r="27" stroke="var(--color-class-5)" strokeDasharray="22.6 169.6" strokeDashoffset="-145" />
            </g>
            <g fill="var(--color-accent-strong)" stroke="var(--color-surface)" strokeWidth="2">
                <rect x="80" y="72" width="32" height="11" rx="5.5" />
                <rect x="80" y="62" width="32" height="11" rx="5.5" />
                <rect x="80" y="52" width="32" height="11" rx="5.5" />
            </g>
        </svg>
    );
}

export function InvestingEmptyCard(): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    const titleId: string = useId();
    return (
        <section aria-labelledby={titleId} className="min-w-0">
            <Card className="flex min-w-0 flex-col gap-4 p-5 min-[900px]:gap-5 min-[900px]:p-8">
                <div className="flex flex-col gap-1.5">
                    <h2
                        id={titleId}
                        className="text-[1.375rem] leading-tight font-extrabold tracking-[-0.02em] text-content min-[900px]:text-2xl"
                    >
                        {t('investing.question')}
                    </h2>
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 min-[900px]:gap-5">
                        <p className="text-base leading-snug text-content">{t('investing.emptySubtitle')}</p>
                        <InvestingEmptyArt />
                    </div>
                </div>
                <p className="rounded-md bg-surface-muted px-3.5 py-3 text-sm leading-relaxed text-content-muted">
                    {t('investing.comingSoon')}
                </p>
            </Card>
        </section>
    );
}
