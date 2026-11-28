import { useState, type ReactElement } from 'react';
import { useNavigate, useSearch, type UseNavigateResult } from '@tanstack/react-router';
import { FileUp } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { RoleGate } from '@/app/providers/role-gate';
import { Button } from '@/shared/ui/button';
import { InvestmentImportModal } from './investment-import-modal';

export function ImportOperationsButton(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioImports', undefined> = useTranslation('portfolioImports');
    const search: { import?: boolean } = useSearch({ strict: false });
    const navigate: UseNavigateResult<string> = useNavigate();
    const [open, setOpen] = useState<boolean>(false);
    const close = (): void => {
        setOpen(false);
        if (search.import === true) {
            void navigate({
                to: '.',
                search: (previous: Record<string, unknown>): Record<string, unknown> => ({ ...previous, import: undefined }),
                replace: true
            });
        }
    };
    return (
        <RoleGate min="editor">
            <Button
                variant="secondary"
                onClick={(): void => {
                    setOpen(true);
                }}
            >
                <FileUp className="size-4" aria-hidden="true" />
                {t('button')}
            </Button>
            {open || search.import === true ? <InvestmentImportModal onClose={close} /> : null}
        </RoleGate>
    );
}
