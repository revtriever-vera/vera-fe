import type { ReactElement } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { LearnPage } from '@/features/study/pages/learn-page';

function LearnMaterialRoute(): ReactElement {
    const { materialId }: { materialId: string } = Route.useParams();
    return <LearnPage materialId={materialId} />;
}

export const Route = createFileRoute('/_auth/_app/learn/$materialId')({
    component: LearnMaterialRoute
});
