import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { BillingState } from '@/shared/lib/billing/billing-context';
import type { FeatureAccess } from '@/shared/lib/billing/billing-types';
import { useBilling } from '@/shared/lib/billing/use-billing';
import { SegmentedControl, type SegmentedOption } from '@/shared/ui/segmented-control';
import { useNoticeChannel, type NoticeChannelControls } from '../lib/use-notice-channel';
import type { NoticeChannel, NoticeChannelState } from '../types';

const LINK: string = 'text-sm font-semibold text-accent-strong underline-offset-4 hover:underline';
const WHATSAPP_PARAMS: { readonly tab: string } = { tab: 'whatsapp' };
const PLAN_PARAMS: { readonly tab: string } = { tab: 'plan' };

function EmailOnlyHint(): ReactElement | null {
    const { t }: UseTranslationResponse<'notices', undefined> = useTranslation('notices');
    const billing: BillingState = useBilling();
    const state: FeatureAccess = billing.featureState('whatsapp');
    if (state === 'premium_required') {
        return (
            <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm text-content-muted">
                <span>{t('channel.freeHint')}</span>
                <Link to="/settings/$tab" params={PLAN_PARAMS} className={LINK}>
                    {t('channel.seePremium')}
                </Link>
            </p>
        );
    }
    if (state === 'available' || state === 'paused') {
        return (
            <Link to="/settings/$tab" params={WHATSAPP_PARAMS} className={LINK}>
                {t('channel.linkNumber')}
            </Link>
        );
    }
    return null;
}

function ChannelChoice({ channel }: { readonly channel: NoticeChannelState }): ReactElement {
    const { t }: UseTranslationResponse<'notices', undefined> = useTranslation('notices');
    const controls: NoticeChannelControls = useNoticeChannel();
    const options: readonly SegmentedOption<NoticeChannel>[] = channel.options.map(
        (value: NoticeChannel): SegmentedOption<NoticeChannel> => ({ value, label: t(`channel.options.${value}`) })
    );
    return (
        <SegmentedControl<NoticeChannel>
            label={t('channel.label')}
            options={options}
            value={channel.current}
            busy={controls.busy}
            onChange={controls.choose}
        />
    );
}

export function NoticeChannelRow({ channel }: { readonly channel: NoticeChannelState }): ReactElement {
    const { t }: UseTranslationResponse<'notices', undefined> = useTranslation('notices');
    const choosable: boolean = channel.options.length > 1;
    return (
        <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <span className="text-sm font-medium text-content">{t('channel.label')}</span>
                {choosable ? (
                    <ChannelChoice channel={channel} />
                ) : (
                    <span className="text-sm text-content">{t(`channel.options.${channel.current}`)}</span>
                )}
            </div>
            {choosable ? null : <EmailOnlyHint />}
        </div>
    );
}
