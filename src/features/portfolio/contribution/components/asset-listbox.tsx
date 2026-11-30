import { useId, useState, type KeyboardEvent, type ReactElement } from 'react';
import type { ClassColorKey } from '../../types';
import type { AssetOption } from '../lib/asset-options';
import { AssetOptionRow } from './asset-option-row';

export interface AssetGroup {
    readonly id: string;
    readonly label: string | null;
    readonly options: readonly AssetOption[];
}

export interface AssetListboxProps {
    readonly id?: string;
    readonly label: string;
    readonly groups: readonly AssetGroup[];
    readonly colorKey: ClassColorKey;
    readonly currency: string;
    readonly showHeldTag: boolean;
    readonly onPick: (option: AssetOption) => void;
    readonly onLeaveTop?: () => void;
}

const MOVES: Readonly<Record<string, (index: number, count: number) => number>> = {
    ArrowDown: (index: number): number => index + 1,
    ArrowUp: (index: number): number => index - 1,
    Home: (): number => 0,
    End: (_index: number, count: number): number => count - 1
};

function optionsIn(container: HTMLElement): HTMLElement[] {
    return Array.from(container.querySelectorAll<HTMLElement>('[role="option"]'));
}

function moveFocus(onLeaveTop: (() => void) | undefined): (event: KeyboardEvent<HTMLDivElement>) => void {
    return (event: KeyboardEvent<HTMLDivElement>): void => {
        const move: ((index: number, count: number) => number) | undefined = MOVES[event.key];
        const options: HTMLElement[] = optionsIn(event.currentTarget);
        const index: number = options.indexOf(event.target as HTMLElement);
        if (move === undefined || index < 0) {
            return;
        }
        event.preventDefault();
        const next: number = move(index, options.length);
        if (next < 0 && onLeaveTop !== undefined) {
            onLeaveTop();
            return;
        }
        options[Math.min(Math.max(next, 0), options.length - 1)]?.focus();
    };
}

interface GroupProps {
    readonly group: AssetGroup;
    readonly offset: number;
    readonly active: number;
    readonly rowProps: Pick<AssetListboxProps, 'colorKey' | 'currency' | 'showHeldTag' | 'onPick'>;
    readonly onActive: (index: number) => void;
}

function OptionGroup({ group, offset, active, rowProps, onActive }: GroupProps): ReactElement {
    const labelId: string = useId();
    return (
        // eslint-disable-next-line sonar/S6819 -- ARIA listbox group: a fieldset cannot sit inside a listbox
        <div role="group" aria-labelledby={group.label === null ? undefined : labelId} className="flex flex-col gap-1.5">
            {group.label === null ? null : (
                <p id={labelId} className="pt-1 text-2xs font-semibold tracking-wide text-content-muted uppercase">
                    {group.label}
                </p>
            )}
            {group.options.map((option: AssetOption, position: number): ReactElement => (
                <AssetOptionRow
                    key={option.key}
                    option={option}
                    {...rowProps}
                    tabIndex={offset + position === active ? 0 : -1}
                    onFocus={(): void => {
                        onActive(offset + position);
                    }}
                />
            ))}
        </div>
    );
}

export function AssetListbox({ id, label, groups, onLeaveTop, ...rowProps }: AssetListboxProps): ReactElement {
    const [active, setActive] = useState<number>(0);
    const offsets: readonly number[] = groups.reduce(
        (acc: readonly number[], group: AssetGroup, index: number): readonly number[] => [...acc, (acc[index] ?? 0) + group.options.length],
        [0]
    );
    const current: number = Math.min(active, Math.max((offsets.at(-1) ?? 0) - 1, 0));
    return (
        // eslint-disable-next-line sonar/S6852, jsx-a11y/interactive-supports-focus -- the focus lives on the options (roving tabindex), not on the listbox
        <div id={id} role="listbox" aria-label={label} onKeyDown={moveFocus(onLeaveTop)} className="flex flex-col gap-3">
            {groups.map((group: AssetGroup, index: number): ReactElement => (
                <OptionGroup
                    key={group.id}
                    group={group}
                    offset={offsets[index] ?? 0}
                    active={current}
                    rowProps={rowProps}
                    onActive={setActive}
                />
            ))}
        </div>
    );
}
