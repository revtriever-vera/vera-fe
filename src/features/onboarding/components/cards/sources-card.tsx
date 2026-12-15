import { useState, type ReactElement } from 'react';
import { Check } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { positionMode, readSourceOptions, type SourceOption } from '../../lib/card-fields';
import { PORTFOLIO_SOURCE_IDS, type PortfolioSourceId } from '../../types';
import type { MessageCardProps } from './card-props';
import { PositionInput } from './position-input';
import { cardFrameClass } from './card-frame';

const KNOWN_SOURCES: ReadonlySet<string> = new Set<string>(PORTFOLIO_SOURCE_IDS);

function isSourceId(id: string): id is PortfolioSourceId {
    return KNOWN_SOURCES.has(id);
}

interface SourceCheckProps {
    readonly option: SourceOption;
    readonly checked: boolean;
    readonly disabled: boolean;
    readonly onToggle: (id: string) => void;
}

function SourceCheck({ option, checked, disabled, onToggle }: SourceCheckProps): ReactElement {
    return (
        <label
            className={cn(
                'relative flex min-h-11 items-start gap-2.5 rounded-control border px-3 py-2 text-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent',
                checked ? 'border-accent bg-accent-soft' : 'border-border',
                disabled ? 'cursor-default' : 'cursor-pointer'
            )}
        >
            <input
                type="checkbox"
                className="peer absolute inset-0 m-0 size-full cursor-[inherit] appearance-none rounded-control opacity-0"
                checked={checked}
                disabled={disabled}
                onChange={(): void => {
                    onToggle(option.id);
                }}
            />
            <span
                aria-hidden="true"
                className={cn(
                    'mt-1 flex size-4 shrink-0 items-center justify-center rounded-sm border peer-disabled:opacity-60',
                    checked ? 'border-accent bg-accent text-accent-contrast' : 'border-border-strong bg-surface'
                )}
            >
                {checked ? <Check className="size-3" strokeWidth={3} /> : null}
            </span>
            <span className="flex flex-col font-bold">
                {option.label}
                <small className="text-xs font-normal text-content-subtle">{option.hint}</small>
            </span>
        </label>
    );
}

export function SourcesCard(props: MessageCardProps): ReactElement | null {
    const { card, open } = props;
    const mode: ReturnType<typeof positionMode> = positionMode(card);
    if (mode !== undefined) {
        if (!open) return null;
        return <PositionInput {...props} consent={mode === 'consent'} manual={<ManualSources {...props} />} />;
    }
    return <ManualSources {...props} />;
}

function ManualSources({ card, open, busy, onAction }: MessageCardProps): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const [picked, setPicked] = useState<ReadonlySet<string>>(new Set<string>());
    const options: readonly SourceOption[] = readSourceOptions(card);
    const disabled: boolean = !open || busy;
    const toggle = (id: string): void => {
        const next: Set<string> = new Set(picked);
        if (!next.delete(id)) {
            next.add(id);
        }
        setPicked(next);
    };
    return (
        <form
            noValidate
            className={cardFrameClass(open)}
            onSubmit={(event): void => {
                event.preventDefault();
                onAction({ type: 'PICK_SOURCES', sources: [...picked].filter(isSourceId) });
            }}
        >
            <fieldset className="relative m-0 flex min-w-0 flex-col gap-1.5 border-0 p-0">
                <legend className="sr-only">{t('sourcesLegend')}</legend>
                {options.map((option: SourceOption): ReactElement => (
                    <SourceCheck key={option.id} option={option} checked={picked.has(option.id)} disabled={disabled} onToggle={toggle} />
                ))}
            </fieldset>
            <div>
                <Button type="submit" disabled={disabled}>
                    {picked.size === 0 ? t('sourcesNone') : t('sourcesContinue')}
                </Button>
            </div>
        </form>
    );
}
