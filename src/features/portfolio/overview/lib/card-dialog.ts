export const NET_WORTH_DIALOGS: { readonly contribute: 'contribute'; readonly targets: 'targets' } = {
    contribute: 'contribute',
    targets: 'targets'
} as const;

export type NetWorthDialog = (typeof NET_WORTH_DIALOGS)[keyof typeof NET_WORTH_DIALOGS];

export type CardDialog = { readonly kind: 'contribute'; readonly amountMinor: number | null } | { readonly kind: 'targets' } | null;
