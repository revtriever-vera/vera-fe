import { useState, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Button } from '@/shared/ui/button';
import { IncomeModeDialog } from '../../components/income-mode-dialog';
import { formatRateBps } from '../../lib/format-bps';
import type { CutsResponse } from '../../types';

export function NoIncomeCard({ cuts }: { readonly cuts: CutsResponse }): ReactElement {
    const { t }: UseTranslationResponse<'spendingCuts', undefined> = useTranslation('spendingCuts');
    const locale: SupportedLocale = useLocale();
    const { canEdit } = useRole();
    const [open, setOpen] = useState<boolean>(false);
    const text: string =
        cuts.goal.bps > 0 ? t('noIncome.textWithGoal', { rate: formatRateBps(cuts.goal.bps, locale) }) : t('noIncome.text');
    return (
        <section className="surface-card flex flex-wrap items-center justify-between gap-4 p-5">
            <p className="text-sm text-content">{text}</p>
            {canEdit ? (
                <Button
                    onClick={(): void => {
                        setOpen(true);
                    }}
                >
                    {t('noIncome.action')}
                </Button>
            ) : null}
            <IncomeModeDialog open={open} onOpenChange={setOpen} />
        </section>
    );
}
