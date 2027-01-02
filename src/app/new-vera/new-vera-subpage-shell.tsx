import type { ReactElement, ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { BrandLogo } from '@/shared/ui/brand-logo';

export function NewVeraSubpageShell({ children }: { readonly children: ReactNode }): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    return (
        <div className="min-h-dvh bg-canvas">
            <header className="bg-surface shadow-top-bar">
                <div className="mx-auto flex min-h-[60px] max-w-[1080px] items-center justify-between gap-4 px-5 py-2 min-[900px]:min-h-[64px] min-[900px]:px-8">
                    <Link
                        to="/"
                        className="rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                        <BrandLogo />
                    </Link>
                    <Link
                        to="/"
                        className="inline-flex min-h-11 items-center gap-2 rounded-control border border-border bg-surface px-3.5 text-sm font-semibold text-content shadow-control transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                        <ArrowLeft className="size-4" aria-hidden="true" />
                        <span>{t('topBar.backToHome')}</span>
                    </Link>
                </div>
            </header>
            <main>{children}</main>
        </div>
    );
}
