import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/_auth/_app/spending/rules')({
    beforeLoad: (): never => {
        throw redirect({ to: '/spending/transactions', search: { panel: 'rules' }, replace: true });
    }
});
