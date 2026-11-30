import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactElement, type RefObject } from 'react';
import { ChevronDown } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { UseQueryResult } from '@tanstack/react-query';
import { cn } from '@/shared/lib/cn';
import { useDebouncedValue } from '@/shared/lib/use-debounced-value';
import { SearchInput } from '@/shared/ui/search-input';
import { useIssuerSearch } from '../api/use-issuer-search.query';
import { issuerKindFor } from '../lib/issuer-kind';
import type { FixedIncomeKind, IssuerItem, IssuerSearchResponse, TitleIssuer } from '../types';
import { IssuerOptions, issuerOptionId } from './issuer-options';

const SEARCH_DEBOUNCE_MS: number = 250;

export interface IssuerPickerProps {
    readonly kind: FixedIncomeKind;
    readonly value: TitleIssuer | null;
    readonly error: string | undefined;
    readonly onChange: (issuer: TitleIssuer | null) => void;
}

function toChoice(item: IssuerItem): TitleIssuer {
    return {
        id: item.id,
        name: item.name,
        groupId: item.groupId,
        groupName: item.groupName,
        kind: item.kind,
        fgcAssociated: item.fgcAssociated
    };
}

interface PickerState {
    readonly open: boolean;
    readonly query: string;
    readonly active: number;
    readonly items: readonly IssuerItem[];
    readonly search: UseQueryResult<IssuerSearchResponse>;
    readonly searched: boolean;
    readonly toggle: () => void;
    readonly close: (focusTrigger: boolean) => void;
    readonly type: (text: string) => void;
    readonly move: (index: number) => void;
}

function usePickerState(kind: FixedIncomeKind, trigger: RefObject<HTMLButtonElement | null>): PickerState {
    const [open, setOpen] = useState<boolean>(false);
    const [query, setQuery] = useState<string>('');
    const [active, setActive] = useState<number>(0);
    const debounced: string = useDebouncedValue(query.trim(), SEARCH_DEBOUNCE_MS);
    const search: UseQueryResult<IssuerSearchResponse> = useIssuerSearch({ kind: issuerKindFor(kind), q: debounced });
    const items: readonly IssuerItem[] = search.data?.items ?? [];
    const close = (focusTrigger: boolean): void => {
        setOpen(false);
        if (focusTrigger) {
            trigger.current?.focus();
        }
    };
    return {
        open,
        query,
        active: Math.min(active, Math.max(items.length - 1, 0)),
        items,
        search,
        searched: debounced !== '',
        toggle: (): void => {
            setQuery('');
            setActive(0);
            setOpen(!open);
        },
        close,
        type: (text: string): void => {
            setQuery(text);
            setActive(0);
        },
        move: (index: number): void => {
            setActive(Math.min(Math.max(index, 0), Math.max(items.length - 1, 0)));
        }
    };
}

const MOVES: Readonly<Record<string, (active: number, count: number) => number>> = {
    ArrowDown: (active: number): number => active + 1,
    ArrowUp: (active: number): number => active - 1,
    Home: (): number => 0,
    End: (_active: number, count: number): number => count - 1
};

function searchKeys(state: PickerState, pick: (item: IssuerItem) => void): (event: KeyboardEvent<HTMLInputElement>) => void {
    return (event: KeyboardEvent<HTMLInputElement>): void => {
        const move: ((active: number, count: number) => number) | undefined = MOVES[event.key];
        const chosen: IssuerItem | undefined = state.items[state.active];
        if (move !== undefined) {
            event.preventDefault();
            state.move(move(state.active, state.items.length));
            return;
        }
        if (event.key === 'Enter' && chosen !== undefined) {
            event.preventDefault();
            pick(chosen);
            return;
        }
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            state.close(true);
        }
    };
}

function triggerKeys(state: PickerState): (event: KeyboardEvent<HTMLButtonElement>) => void {
    return (event: KeyboardEvent<HTMLButtonElement>): void => {
        if (event.key === 'ArrowDown' && !state.open) {
            event.preventDefault();
            state.toggle();
        }
    };
}

interface TriggerProps {
    readonly state: PickerState;
    readonly triggerRef: RefObject<HTMLButtonElement | null>;
    readonly value: TitleIssuer | null;
    readonly labelId: string;
    readonly popId: string;
    readonly errorId: string;
    readonly error: string | undefined;
}

function Trigger({ state, triggerRef, value, labelId, popId, errorId, error }: TriggerProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    return (
        <button
            ref={triggerRef}
            type="button"
            role="combobox"
            aria-haspopup="listbox"
            aria-expanded={state.open}
            aria-controls={popId}
            aria-labelledby={labelId}
            aria-invalid={error === undefined ? undefined : true}
            aria-describedby={error === undefined ? undefined : errorId}
            onClick={state.toggle}
            onKeyDown={triggerKeys(state)}
            className={cn(
                'flex w-full items-center justify-between gap-2 rounded-control border border-border bg-surface-muted px-3 py-2 text-start text-sm text-content aria-[invalid=true]:border-critical',
                state.open ? 'border-accent ring-2 ring-accent/20' : null
            )}
        >
            <span className={cn('min-w-0 truncate', value === null ? 'text-content-subtle' : null)}>
                {value === null ? t('fixedIncome.issuer.choose') : value.name}
            </span>
            <ChevronDown
                aria-hidden="true"
                className={cn('size-4 shrink-0 text-content-subtle transition-transform', state.open ? 'rotate-180' : null)}
            />
        </button>
    );
}

function CountStatus({ state }: { readonly state: PickerState }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const text: string = state.search.data === undefined ? '' : t('fixedIncome.issuer.count', { count: state.items.length });
    return <output className="sr-only">{text}</output>;
}

interface PopoverProps {
    readonly state: PickerState;
    readonly popId: string;
    readonly onPick: (item: IssuerItem) => void;
}

function Popover({ state, popId, onPick }: PopoverProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const listId: string = `${popId}-list`;
    const activeItem: IssuerItem | undefined = state.items[state.active];
    const input: RefObject<HTMLInputElement | null> = useRef<HTMLInputElement | null>(null);
    useEffect((): void => {
        input.current?.focus();
    }, []);
    return (
        // eslint-disable-next-line sonar/S6819 -- keyboard delegation wrapper for the issuer combobox popover
        <div
            id={popId}
            role="presentation"
            onKeyDown={searchKeys(state, onPick)}
            className="absolute inset-x-0 top-full z-20 mt-1 flex flex-col gap-1.5 rounded-control border border-border bg-surface p-2 shadow-popover"
        >
            <SearchInput
                value={state.query}
                onChange={state.type}
                placeholder={t('fixedIncome.issuer.search')}
                label={t('fixedIncome.issuer.search')}
                inputRef={input}
                combobox={{ listId, activeId: activeItem === undefined ? undefined : issuerOptionId(listId, activeItem) }}
            />
            <IssuerOptions
                listId={listId}
                items={state.items}
                active={state.active}
                search={state.search}
                searched={state.searched}
                onPick={onPick}
            />
            <CountStatus state={state} />
        </div>
    );
}

function closeOnLeave(state: PickerState): (event: FocusEvent<HTMLDivElement>) => void {
    return (event: FocusEvent<HTMLDivElement>): void => {
        if (state.open && !(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) {
            state.close(false);
        }
    };
}

export function IssuerPicker({ kind, value, error, onChange }: IssuerPickerProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const triggerRef: RefObject<HTMLButtonElement | null> = useRef<HTMLButtonElement | null>(null);
    const state: PickerState = usePickerState(kind, triggerRef);
    const labelId: string = useId();
    const popId: string = useId();
    const errorId: string = useId();
    const pick = (item: IssuerItem): void => {
        onChange(toChoice(item));
        state.close(true);
    };
    return (
        // eslint-disable-next-line sonar/S6848 -- closes the popover when focus leaves the field; the controls inside are native
        <div className="flex flex-col gap-1.5" onBlur={closeOnLeave(state)}>
            <span id={labelId} className="text-sm font-medium text-content">
                {t('fixedIncome.issuer.label')}
            </span>
            <div className="relative">
                <Trigger
                    state={state}
                    triggerRef={triggerRef}
                    value={value}
                    labelId={labelId}
                    popId={popId}
                    errorId={errorId}
                    error={error}
                />
                {state.open ? <Popover state={state} popId={popId} onPick={pick} /> : null}
            </div>
            {error === undefined ? null : (
                <p id={errorId} role="alert" className="text-2xs text-critical">
                    {error}
                </p>
            )}
        </div>
    );
}
