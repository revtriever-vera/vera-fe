import { useState, type ReactElement } from 'react';
import { ChevronDown } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import { SegmentedControl, type SegmentedOption } from '@/shared/ui/segmented-control';

const PROVIDERS: readonly ['gmail', 'outlook'] = ['gmail', 'outlook'] as const;

type Provider = (typeof PROVIDERS)[number];

const STEPS: readonly ['one', 'two', 'three', 'four'] = ['one', 'two', 'three', 'four'] as const;

type Step = (typeof STEPS)[number];

function GuideSteps({ provider }: { readonly provider: Provider }): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    return (
        <ol aria-label={t('guide.stepsLabel', { provider: t(`guide.${provider}`) })} className="flex flex-col gap-3">
            {STEPS.map((step: Step, index: number): ReactElement => (
                <li key={step} className="flex gap-3 text-sm text-content">
                    <span
                        aria-hidden="true"
                        className="grid size-6 shrink-0 place-items-center rounded-full bg-accent-soft text-2xs font-bold text-accent-strong"
                    >
                        {index + 1}
                    </span>
                    <span className="min-w-0 pt-0.5">{t(`guide.${provider}Steps.${step}`)}</span>
                </li>
            ))}
        </ol>
    );
}

export function ForwardGuide(): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const [provider, setProvider] = useState<Provider>('gmail');
    const options: readonly SegmentedOption<Provider>[] = PROVIDERS.map((value: Provider): SegmentedOption<Provider> => ({
        value,
        label: t(`guide.${value}`)
    }));
    return (
        <Card className="p-0">
            <details className="group">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-card px-4 py-3 text-base font-semibold text-content [&::-webkit-details-marker]:hidden">
                    {t('guide.toggle')}
                    <ChevronDown
                        className="size-4 text-content-muted transition-transform group-open:rotate-180 motion-reduce:transition-none"
                        aria-hidden="true"
                    />
                </summary>
                <div className="flex flex-col gap-4 px-4 pb-4">
                    <p className="text-sm text-content-muted">{t('guide.intro')}</p>
                    <SegmentedControl label={t('guide.providerLabel')} options={options} value={provider} onChange={setProvider} />
                    <GuideSteps provider={provider} />
                </div>
            </details>
        </Card>
    );
}
