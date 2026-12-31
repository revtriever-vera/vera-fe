import type { ReactElement } from 'react';
import { ExternalLink } from 'lucide-react';
import { Trans, useTranslation, type UseTranslationResponse } from 'react-i18next';
import { track } from '@/shared/lib/analytics';
import { PLUGGY_HOSTS, PLUGGY_LINKS, type PluggyTarget } from '@/shared/lib/pluggy-links';
import type { TutorialProgress } from '@/shared/lib/use-tutorial-progress';
import type { TutorialStepDefinition } from '../lib/tutorial-steps';

export function tutorialStepId(step: number): string {
    return `tutorial-step-${String(step)}`;
}

export function PluggyLink({ target, children }: { readonly target: PluggyTarget; readonly children?: string }): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    return (
        <a
            href={PLUGGY_LINKS[target]}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1 font-semibold text-accent-strong underline underline-offset-2"
            onClick={(): void => {
                track('spending_pluggy_link_clicked', { target });
            }}
        >
            {children ?? PLUGGY_HOSTS[target]}
            <ExternalLink className="size-3.5" aria-hidden="true" />
            <span className="sr-only">{t('tutorial.newTab')}</span>
        </a>
    );
}

interface TutorialStepProps {
    readonly definition: TutorialStepDefinition;
    readonly progress: TutorialProgress;
}

function StepLines({ definition }: Pick<TutorialStepProps, 'definition'>): ReactElement {
    return (
        <div className="flex flex-col gap-1">
            {definition.lines.map((line): ReactElement => (
                <p key={line} className="leading-normal">
                    <Trans
                        i18nKey={line}
                        ns="spendingConnections"
                        components={{
                            meu: <PluggyLink target="meu" />,
                            dashboard: <PluggyLink target="dashboard" />,
                            customization: <PluggyLink target="customization" />,
                            applications: <PluggyLink target="applications" />,
                            b: <b />
                        }}
                    />
                </p>
            ))}
        </div>
    );
}

export function TutorialStep({ definition, progress }: TutorialStepProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const { step } = definition;
    const done: boolean = step < progress.current;
    const current: boolean = step === progress.current;
    return (
        <li
            id={tutorialStepId(step)}
            aria-current={current ? 'step' : undefined}
            className="flex scroll-mb-[50dvh] flex-col gap-1 text-sm text-content-muted lg:scroll-mb-16 aria-current:rounded-control aria-current:bg-surface-muted aria-current:p-3"
        >
            <div className="flex flex-wrap items-center gap-x-2">
                <h3 tabIndex={-1} className="text-sm font-semibold text-content">
                    {t('tutorial.heading', { step, title: t(definition.title) })}
                </h3>
                {current ? <span className="font-medium text-accent-strong">{t('tutorial.current')}</span> : null}
                {done && progress.current > 3 ? <span>{t('tutorial.done')}</span> : null}
            </div>
            <StepLines definition={definition} />
            {step <= 2 && progress.current <= 3 ? (
                <label className="flex min-h-11 items-center gap-2">
                    <input
                        type="checkbox"
                        className="size-4 accent-accent"
                        checked={done}
                        aria-label={t('tutorial.doneStep', { step })}
                        onChange={(): void => {
                            progress.toggle(step);
                        }}
                    />
                    {t('tutorial.done')}
                </label>
            ) : null}
        </li>
    );
}
