import type { KeyboardEvent, PointerEvent, ReactElement } from 'react';

export interface ChartScrubberProps {
    readonly label: string;
    readonly count: number;
    readonly index: number;
    readonly valueText: string;
    readonly toIndex: (ratio: number) => number;
    readonly onChange: (index: number) => void;
}

const STEP_KEYS: Readonly<Record<string, number>> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 };

function nextIndex(key: string, index: number, count: number): number | null {
    if (key === 'Home') {
        return 0;
    }
    if (key === 'End') {
        return count - 1;
    }
    const step: number | undefined = STEP_KEYS[key];
    return step === undefined ? null : Math.min(count - 1, Math.max(0, index + step));
}

export function ChartScrubber({ label, count, index, valueText, toIndex, onChange }: ChartScrubberProps): ReactElement {
    const pick = (event: PointerEvent<HTMLDivElement>): void => {
        const box: DOMRect = event.currentTarget.getBoundingClientRect();
        onChange(toIndex(box.width === 0 ? 0 : (event.clientX - box.left) / box.width));
    };
    const press = (event: KeyboardEvent<HTMLDivElement>): void => {
        const next: number | null = nextIndex(event.key, index, count);
        if (next !== null) {
            event.preventDefault();
            onChange(next);
        }
    };
    return (
        <div
            role="slider"
            tabIndex={0}
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={Math.max(0, count - 1)}
            aria-valuenow={index}
            aria-valuetext={valueText}
            onPointerDown={pick}
            onPointerMove={pick}
            onKeyDown={press}
            className="absolute inset-0 cursor-crosshair touch-pan-y rounded-control focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        />
    );
}
