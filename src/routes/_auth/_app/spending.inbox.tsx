import { createFileRoute } from '@tanstack/react-router';
import { InboxPage } from '@/features/spending/inbox/pages/inbox-page';

export const Route = createFileRoute('/_auth/_app/spending/inbox')({
    component: InboxPage
});
