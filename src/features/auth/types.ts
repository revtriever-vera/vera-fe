import type { paths } from '@/shared/lib/api/schema';

export type SessionIdentity = paths['/auth/me']['get']['responses']['200']['content']['application/json'];
export type GoogleLoginResponse = paths['/auth/google']['post']['responses']['200']['content']['application/json'];
export type LoginSession = Extract<GoogleLoginResponse, { outcome: 'authenticated' }>;
export type LoginCodeSent = paths['/auth/email/code']['post']['responses']['202']['content']['application/json'];
export type EmailLoginResponse = paths['/auth/email/verify']['post']['responses']['200']['content']['application/json'];
export type TotpEnrollment = paths['/auth/totp/enroll']['post']['responses']['200']['content']['application/json'];
export type TotpActivation = paths['/auth/totp/activate']['post']['responses']['200']['content']['application/json'];
export type TotpVerification = paths['/auth/totp/verify']['post']['responses']['200']['content']['application/json'];
export type LoginProvider = SessionIdentity['loginProvider'];
export type SessionRole = SessionIdentity['role'];
export type SessionLocale = SessionIdentity['locale'];
export type AccountModules = SessionIdentity['modules'];
export type InvitePreview = paths['/invites/{token}']['get']['responses']['200']['content']['application/json'];
export type OfferPreview = paths['/signup-links/{token}']['get']['responses']['200']['content']['application/json'];
export type RedeemedOffer = paths['/billing/offer/redeem']['post']['responses']['200']['content']['application/json'];
export type OfferOutcome = NonNullable<LoginSession['offer']>;

export const EMAIL_LOGIN_STEP = { email: 'email', code: 'code' } as const;
export type EmailLoginStep = (typeof EMAIL_LOGIN_STEP)[keyof typeof EMAIL_LOGIN_STEP];

export const LOGIN_CODE_ERROR = {
    invalid: 'identity.login_code_invalid',
    spent: 'identity.login_code_spent',
    cooldown: 'identity.login_code_cooldown'
} as const;
