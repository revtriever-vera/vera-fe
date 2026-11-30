import { Search, X } from 'lucide-react';
import type { ReactElement, Ref } from 'react';
import { cn } from '@/shared/lib/cn';

export interface SearchInputProps {
    readonly value: string;
    readonly onChange: (value: string) => void;
    readonly placeholder: string;
    readonly label: string;
    readonly className?: string;
    readonly combobox?: SearchComboboxProps;
    readonly inputRef?: Ref<HTMLInputElement>;
    readonly clear?: SearchClearProps;
}

export interface SearchClearProps {
    readonly label: string;
    readonly onClear: () => void;
}

function ClearButton({ clear }: { readonly clear: SearchClearProps }): ReactElement {
    return (
        <button
            type="button"
            aria-label={clear.label}
            onClick={clear.onClear}
            className="absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 place-items-center rounded-full text-content-muted hover:bg-surface-muted hover:text-content"
        >
            <X aria-hidden="true" className="size-4" />
        </button>
    );
}

export interface SearchComboboxProps {
    readonly listId: string;
    readonly activeId: string | undefined;
    readonly expanded?: boolean;
}

interface ComboboxAttributes {
    readonly role?: 'combobox';
    readonly 'aria-expanded'?: boolean;
    readonly 'aria-controls'?: string;
    readonly 'aria-activedescendant'?: string;
    readonly 'aria-autocomplete'?: 'list';
}

function comboboxAttributes(combobox: SearchComboboxProps | undefined): ComboboxAttributes {
    if (combobox === undefined) {
        return {};
    }
    return {
        role: 'combobox',
        'aria-expanded': combobox.expanded ?? true,
        'aria-controls': combobox.expanded === false ? undefined : combobox.listId,
        'aria-activedescendant': combobox.activeId,
        'aria-autocomplete': 'list'
    };
}

export function SearchInput({ value, onChange, placeholder, label, className, combobox, inputRef, clear }: SearchInputProps): ReactElement {
    const clearable: boolean = clear !== undefined && value !== '';
    return (
        <div className={cn('relative', className)}>
            <input
                ref={inputRef}
                type="search"
                value={value}
                onChange={(event): void => {
                    onChange(event.target.value);
                }}
                placeholder={placeholder}
                aria-label={label}
                {...comboboxAttributes(combobox)}
                className={cn(
                    'w-full rounded-full border border-border bg-surface-muted py-2.5 pl-10 text-sm text-content transition outline-none placeholder:text-content-subtle focus:border-accent focus:bg-surface focus:ring-4 focus:ring-accent/10 [&::-webkit-search-cancel-button]:hidden',
                    clearable ? 'pr-11' : 'pr-4'
                )}
            />
            <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-content-subtle"
                aria-hidden="true"
            />
            {clearable && clear !== undefined ? <ClearButton clear={clear} /> : null}
        </div>
    );
}
