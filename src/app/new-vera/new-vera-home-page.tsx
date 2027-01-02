import { useRef, useState, type ReactElement, type RefObject } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { useSession } from '@/app/providers/session-provider';
import { useAccounts } from '@/features/spending/api/use-accounts.query';
import { useCategories } from '@/features/spending/api/use-categories.query';
import { formatMonthTitle } from '@/features/spending/lib/format-month';
import { useSurplusSummary } from '@/features/spending/surplus/api/use-surplus-summary.query';
import { SpendingSurplusCard } from '@/features/spending/surplus/components/spending-surplus-card';
import { useSurplusUpload, type SurplusUploadController } from '@/features/spending/surplus/lib/use-surplus-upload';
import type { AccountsResponse, CategoriesResponse, MonthlySummary } from '@/features/spending/types';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Avatar } from '@/shared/ui/avatar';
import { BrandLogo } from '@/shared/ui/brand-logo';
import { ComposerBar } from '@/shared/ui/composer-bar';
import { InvestingEmptyCard } from './investing-empty-card';

function firstNameOf(fullName: string | undefined): string {
    const trimmed: string = (fullName ?? '').trim();
    if (trimmed === '') {
        return '';
    }
    return trimmed.split(/\s+/)[0] ?? '';
}

function HomeHeader({ userName }: { readonly userName: string }): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    const firstName: string = firstNameOf(userName);
    const accountLabel: string = firstName === '' ? t('topBar.accountFallback') : t('topBar.accountLabel', { name: firstName });
    return (
        <header className="bg-surface shadow-top-bar">
            <div className="mx-auto flex min-h-[60px] max-w-[1080px] items-center justify-between px-5 py-2 min-[900px]:min-h-[64px] min-[900px]:px-8">
                <BrandLogo />
                <Link
                    to="/settings"
                    aria-label={accountLabel}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                    <Avatar name={userName} className="size-11 text-base" />
                </Link>
            </div>
        </header>
    );
}

function HomeIntro({ summary, userName }: { readonly summary: MonthlySummary | undefined; readonly userName: string }): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    const locale: SupportedLocale = useLocale();
    if (summary?.hasData === true) {
        return (
            <div className="mb-3.5 min-[900px]:mb-6">
                <h1 className="text-[1.625rem] leading-[1.15] font-extrabold tracking-[-0.02em] text-content min-[900px]:text-[2rem]">
                    {formatMonthTitle(summary.month, locale)}
                </h1>
            </div>
        );
    }
    const firstName: string = firstNameOf(userName);
    const heading: string = firstName === '' ? t('intro.greetingNoName') : t('intro.greeting', { name: firstName });
    return (
        <div className="mb-3.5 min-[900px]:mb-6">
            <h1 className="text-[1.625rem] leading-[1.15] font-extrabold tracking-[-0.02em] text-content min-[900px]:text-[2rem]">
                {heading}
            </h1>
            <p className="mt-2 max-w-[34rem] text-base leading-snug text-content-muted">{t('intro.lead')}</p>
        </div>
    );
}

function useActiveSurplusSummary(selectedMonth: string | undefined): UseQueryResult<MonthlySummary> {
    const primary: UseQueryResult<MonthlySummary> = useSurplusSummary(selectedMonth);
    const fallbackMonth: string | undefined =
        selectedMonth === undefined && primary.data?.hasData === false ? primary.data.availableMonths.at(-1) : undefined;
    const secondary: UseQueryResult<MonthlySummary> = useSurplusSummary(fallbackMonth, fallbackMonth !== undefined);
    return fallbackMonth === undefined ? primary : secondary;
}

function HomeGrid({
    summaryQuery,
    accounts,
    categories,
    canEdit,
    upload,
    fileInputRef
}: {
    readonly summaryQuery: UseQueryResult<MonthlySummary>;
    readonly accounts: AccountsResponse['accounts'];
    readonly categories: CategoriesResponse['categories'];
    readonly canEdit: boolean;
    readonly upload: SurplusUploadController;
    readonly fileInputRef: RefObject<HTMLInputElement | null>;
}): ReactElement {
    return (
        <div className="grid items-start gap-5 min-[900px]:grid-cols-2 min-[900px]:gap-6">
            <SpendingSurplusCard
                summary={summaryQuery.data}
                isPending={summaryQuery.isPending}
                isError={summaryQuery.isError}
                onRetryLoad={(): void => {
                    void summaryQuery.refetch();
                }}
                accounts={accounts}
                categories={categories}
                canEdit={canEdit}
                upload={upload}
                fileInputRef={fileInputRef}
            />
            <InvestingEmptyCard />
        </div>
    );
}

function useNewVeraHomeState(): {
    readonly summaryQuery: UseQueryResult<MonthlySummary>;
    readonly accounts: AccountsResponse['accounts'];
    readonly categories: CategoriesResponse['categories'];
    readonly upload: SurplusUploadController;
} {
    const [selectedMonth, setSelectedMonth] = useState<string | undefined>(undefined);
    const summaryQuery: UseQueryResult<MonthlySummary> = useActiveSurplusSummary(selectedMonth);
    const accountsQuery: UseQueryResult<AccountsResponse> = useAccounts();
    const categoriesQuery: UseQueryResult<CategoriesResponse> = useCategories();
    const accounts: AccountsResponse['accounts'] = accountsQuery.data?.accounts ?? [];
    const categories: CategoriesResponse['categories'] = categoriesQuery.data?.categories ?? [];
    const upload: SurplusUploadController = useSurplusUpload({
        accounts,
        onMonthImported: setSelectedMonth,
        onImportUndone: (): void => {
            setSelectedMonth(undefined);
        }
    });
    return { summaryQuery, accounts, categories, upload };
}

export function NewVeraHomePage(): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    const { user } = useSession();
    const { canEdit } = useRole();
    const fileInputRef: RefObject<HTMLInputElement | null> = useRef<HTMLInputElement | null>(null);
    const { summaryQuery, accounts, categories, upload } = useNewVeraHomeState();
    const userName: string = user?.name ?? '';
    return (
        <div className="flex h-dvh flex-col overflow-hidden bg-canvas">
            <div className="app-canvas min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-py-4">
                <HomeHeader userName={userName} />
                <main className="mx-auto max-w-[1080px] px-5 pt-4.5 pb-10 min-[900px]:px-8 min-[900px]:pt-9 min-[900px]:pb-14">
                    <HomeIntro summary={summaryQuery.data} userName={userName} />
                    <HomeGrid
                        summaryQuery={summaryQuery}
                        accounts={accounts}
                        categories={categories}
                        canEdit={canEdit}
                        upload={upload}
                        fileInputRef={fileInputRef}
                    />
                </main>
            </div>
            <ComposerBar
                prompt={upload.busy ? t('composer.uploadingPrompt') : t('composer.fileOnlyPrompt')}
                busy={upload.busy}
                disabled={!canEdit}
                onAttach={(): void => {
                    if (!upload.busy) {
                        fileInputRef.current?.click();
                    }
                }}
            />
        </div>
    );
}
