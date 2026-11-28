import { BadgeCheck, ExternalLink, TriangleAlert } from 'lucide-react';
import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatIsoDate } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Badge } from '@/shared/ui/badge';
import type { DownloadGuide as Guide, GuideLink } from '../../lib/card-fields';
import { quotedParts, type TextPart } from '../../lib/quoted-parts';

function RichStep({ text }: { readonly text: string }): ReactElement {
    return (
        <>
            {quotedParts(text).map((part: TextPart, index: number): ReactElement =>
                part.quoted ? (
                    <b key={`${String(index)}-${part.text}`}>{part.text}</b>
                ) : (
                    <span key={`${String(index)}-${part.text}`}>{part.text}</span>
                )
            )}
        </>
    );
}

function GuideLinks({ links }: { readonly links: readonly GuideLink[] }): ReactElement | null {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    if (links.length === 0) {
        return null;
    }
    return (
        <p className="m-0 flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
            {links.map((link: GuideLink): ReactElement => (
                <a
                    key={link.url}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={t('guideLink', { label: link.label })}
                    className="inline-flex items-center gap-1 font-bold text-accent-strong underline-offset-2 hover:underline"
                >
                    {link.label}
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
            ))}
        </p>
    );
}

function CheckedSeal({ checked, reviewedOn }: Pick<Guide, 'checked' | 'reviewedOn'>): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const locale: SupportedLocale = useLocale();
    if (!checked) {
        return (
            <Badge tone="caution" className="self-start whitespace-normal">
                <TriangleAlert className="size-3.5 shrink-0" aria-hidden="true" />
                {t('guideUnchecked')}
            </Badge>
        );
    }
    return (
        <Badge tone="positive" className="self-start whitespace-normal">
            <BadgeCheck className="size-3.5 shrink-0" aria-hidden="true" />
            {reviewedOn === '' ? t('guideCheckedUndated') : t('guideChecked', { date: formatIsoDate(reviewedOn, locale) })}
        </Badge>
    );
}

export function DownloadGuide({ guide }: { readonly guide: Guide }): ReactElement {
    return (
        <details open className="rounded-control border border-border bg-surface px-3 py-2.5">
            <summary className="cursor-pointer text-sm font-bold">{guide.title}</summary>
            <div className="mt-2 flex flex-col gap-2 text-sm">
                {guide.where === '' ? null : <p className="m-0 text-content-muted">{guide.where}</p>}
                <ol className="m-0 flex flex-col gap-1.5 pl-5">
                    {guide.steps.map((step: string): ReactElement => (
                        <li key={step}>
                            <RichStep text={step} />
                        </li>
                    ))}
                </ol>
                {guide.notes.length === 0 ? null : (
                    <ul className="m-0 flex flex-col gap-1 pl-5 text-xs text-content-muted">
                        {guide.notes.map((note: string): ReactElement => (
                            <li key={note}>{note}</li>
                        ))}
                    </ul>
                )}
                <GuideLinks links={guide.links} />
                <CheckedSeal checked={guide.checked} reviewedOn={guide.reviewedOn} />
            </div>
        </details>
    );
}
