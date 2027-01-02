import type { ApiPaths } from '@/shared/lib/api/api-paths';

export type SessionIdentity = ApiPaths['/auth/me']['get']['responses']['200']['content']['application/json'];
export type GoogleLoginResponse = ApiPaths['/auth/google']['post']['responses']['200']['content']['application/json'];
export type LoginSession = Extract<GoogleLoginResponse, { outcome: 'authenticated' }>;
export type LoginCodeSent = ApiPaths['/auth/email/code']['post']['responses']['202']['content']['application/json'];
export type EmailLoginResponse = ApiPaths['/auth/email/verify']['post']['responses']['200']['content']['application/json'];
export type TotpEnrollment = ApiPaths['/auth/totp/enroll']['post']['responses']['200']['content']['application/json'];
export type TotpActivation = ApiPaths['/auth/totp/activate']['post']['responses']['200']['content']['application/json'];
export type TotpVerification = ApiPaths['/auth/totp/verify']['post']['responses']['200']['content']['application/json'];
export type LoginProvider = SessionIdentity['loginProvider'];
export type SessionRole = SessionIdentity['role'];
export type SessionLocale = SessionIdentity['locale'];
export type AccountModules = SessionIdentity['modules'];
export type InvitePreview = ApiPaths['/invites/{token}']['get']['responses']['200']['content']['application/json'];
export type OfferPreview = ApiPaths['/signup-links/{token}']['get']['responses']['200']['content']['application/json'];
export type RedeemedOffer = ApiPaths['/billing/offer/redeem']['post']['responses']['200']['content']['application/json'];
export type OfferOutcome = NonNullable<LoginSession['offer']>;

export const EMAIL_LOGIN_STEP = { email: 'email', code: 'code' } as const;
export type EmailLoginStep = (typeof EMAIL_LOGIN_STEP)[keyof typeof EMAIL_LOGIN_STEP];

export const LOGIN_CODE_ERROR = {
    invalid: 'identity.login_code_invalid',
    spent: 'identity.login_code_spent',
    cooldown: 'identity.login_code_cooldown'
} as const;
