import type { ReactElement } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { LearnPage } from '@/features/study/pages/learn-page';

function LearnRoute(): ReactElement {
    return <LearnPage />;
}

export const Route = createFileRoute('/_auth/_app/learn/')({
    component: LearnRoute
});
