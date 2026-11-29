import type { ReactElement } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useModules } from '@/app/providers/use-modules';
import { HomePage } from '@/features/home/pages/home-page';
import { CurrentMonthSpotlight } from '@/features/spending/uncategorized/components/current-month-spotlight';

function HomeRoute(): ReactElement {
    const { modules } = useModules();
    return <HomePage>{modules.spending ? <CurrentMonthSpotlight /> : null}</HomePage>;
}

export const Route = createFileRoute('/_auth/_app/')({
    component: HomeRoute
});
