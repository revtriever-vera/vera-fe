import type { ReactElement } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { BankReturnPage } from '@/features/spending/connections/pages/bank-return-page';
import { bankReturnSearchSchema, type BankReturnSearch } from '@/features/spending/connections/schemas/bank-return-search.schema';

function BankReturnRoute(): ReactElement {
    const search: BankReturnSearch = Route.useSearch();
    return <BankReturnPage search={search} />;
}

export const Route = createFileRoute('/_auth/_app/bank-return')({
    validateSearch: bankReturnSearchSchema,
    component: BankReturnRoute
});
