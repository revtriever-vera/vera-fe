import type { ReactElement } from 'react';
import loginPhoto from '@/assets/login/vera-login.jpg';
import { env } from '@/shared/config/env';
import { BrandMark } from '@/shared/ui/brand-mark';

export function LoginHero(): ReactElement {
    const photoUrl: string = env.VITE_LOGIN_PHOTO_URL === '' ? loginPhoto : env.VITE_LOGIN_PHOTO_URL;
    return (
        <div aria-hidden="true" className="relative overflow-hidden">
            <div className="login-photo-placeholder absolute inset-0" />
            <img src={photoUrl} alt="" className="absolute inset-0 size-full max-w-none object-cover object-[55%_30%]" />
            <div className="login-photo-overlay absolute inset-0" />
            <div className="absolute bottom-7 left-7 hidden size-14 place-items-center rounded-2xl bg-accent-contrast/20 text-accent-contrast backdrop-blur-sm min-[861px]:grid">
                <BrandMark size={34} tone="light" />
            </div>
        </div>
    );
}
