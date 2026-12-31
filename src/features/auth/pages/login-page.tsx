import { useEffect, useState, type ReactElement } from 'react';
import { EndorsementSeal } from '@/shared/ui/endorsement-seal';
import { Navigate, useNavigate, type UseNavigateResult } from '@tanstack/react-router';
import { useSession } from '@/app/providers/session-provider';
import { LoginBox } from '../components/login-box';
import { LoginHero } from '../components/login-hero';

interface LoginPageProps {
    readonly redirectTo?: string;
    readonly accountDeleted?: boolean;
    readonly accountLeft?: boolean;
}

export function LoginPage({ redirectTo = '/', accountDeleted = false, accountLeft = false }: LoginPageProps): ReactElement {
    const { isRestoring, isAuthenticated } = useSession();
    const navigate: UseNavigateResult<string> = useNavigate();
    const [showDeleted] = useState<boolean>(accountDeleted);
    const [showLeft] = useState<boolean>(accountLeft);

    useEffect((): void => {
        if (accountDeleted || accountLeft) {
            void navigate({ to: '/login', search: (previous: { redirect?: string }) => ({ redirect: previous.redirect }), replace: true });
        }
    }, [accountDeleted, accountLeft, navigate]);

    if (isRestoring) {
        return <main className="min-h-dvh bg-surface" />;
    }
    if (isAuthenticated) {
        return <Navigate to={redirectTo} href={redirectTo} replace />;
    }

    return (
        <main className="grid min-h-dvh grid-cols-[minmax(0,1fr)] grid-rows-[220px_1fr] bg-surface min-[861px]:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] min-[861px]:grid-rows-1">
            <LoginHero />
            <div className="relative grid grid-cols-[minmax(0,1fr)] content-start justify-items-center px-[clamp(16px,5vw,64px)] py-8 min-[861px]:place-content-center min-[861px]:place-items-center min-[861px]:py-10 min-[861px]:pb-16">
                <LoginBox accountDeleted={showDeleted} accountLeft={showLeft} />
                <EndorsementSeal className="mt-7 min-[861px]:absolute min-[861px]:inset-x-0 min-[861px]:bottom-5 min-[861px]:mt-0" />
            </div>
        </main>
    );
}
