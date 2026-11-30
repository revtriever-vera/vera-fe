import type { ReactElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import {
    RouterProvider,
    createMemoryHistory,
    createRootRoute,
    createRoute,
    createRouter,
    type AnyRoute,
    type AnyRouter
} from '@tanstack/react-router';
import { BillingProvider } from '@/app/providers/billing-provider';
import { LocaleSync } from '@/app/providers/locale-sync';
import { RoleSync } from '@/app/providers/role-sync';
import { SampleDataProvider } from '@/app/providers/sample-data-provider';
import { SessionProvider } from '@/app/providers/session-provider';
import { ToastProvider } from '@/app/providers/toast-provider';
import { signedInHandlers } from '../msw/handlers/auth.handlers';
import { server } from '../msw/server';
import { registerRenderedClient } from '../rendered-clients';

export interface RenderSignedInOptions {
    readonly path?: string;
    readonly signedIn?: boolean;
}

export function renderSignedIn(ui: ReactElement, { path = '/', signedIn = true }: RenderSignedInOptions = {}): AnyRouter {
    if (signedIn) {
        server.use(...signedInHandlers());
    }
    const client: QueryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    registerRenderedClient(client);
    const page: () => ReactElement = (): ReactElement => (
        <>
            <RoleSync />
            <BillingProvider>
                <SampleDataProvider>{ui}</SampleDataProvider>
            </BillingProvider>
        </>
    );
    const root: AnyRoute = createRootRoute({ component: page });
    const catchAll: AnyRoute = createRoute({ getParentRoute: () => root, path: '$', component: page });
    const router: AnyRouter = createRouter({
        routeTree: root.addChildren([catchAll]),
        history: createMemoryHistory({ initialEntries: [path] })
    });
    render(
        <QueryClientProvider client={client}>
            <SessionProvider>
                <LocaleSync />
                <ToastProvider>
                    <RouterProvider router={router} />
                </ToastProvider>
            </SessionProvider>
        </QueryClientProvider>
    );
    return router;
}
