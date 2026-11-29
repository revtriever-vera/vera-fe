export const PLOT_WIDTH: number = 1000;
export const PLOT_HEIGHT: number = 300;

const NICE_STEPS: readonly number[] = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];

export function niceCeiling(value: number): number {
    if (value <= 0) {
        return 1;
    }
    const magnitude: number = 10 ** Math.floor(Math.log10(value));
    const step: number = NICE_STEPS.find((candidate: number): boolean => candidate * magnitude >= value) ?? 10;
    return step * magnitude;
}

export function xAt(index: number, count: number): number {
    if (count <= 1) {
        return PLOT_WIDTH / 2;
    }
    return (index * PLOT_WIDTH) / (count - 1);
}

export function slotCenter(index: number, count: number): number {
    return ((index + 0.5) * PLOT_WIDTH) / Math.max(1, count);
}

export function yAt(value: number, max: number): number {
    return PLOT_HEIGHT - (value / max) * PLOT_HEIGHT;
}

export function yInRange(value: number, min: number, max: number): number {
    const span: number = max - min;
    if (span <= 0) {
        return PLOT_HEIGHT;
    }
    return PLOT_HEIGHT - ((value - min) / span) * PLOT_HEIGHT;
}

export function percentOf(coordinate: number, size: number): string {
    return `${String((coordinate / size) * 100)}%`;
}

export function nearestIndex(ratio: number, count: number): number {
    if (count <= 1) {
        return 0;
    }
    const clamped: number = Math.min(1, Math.max(0, ratio));
    return Math.round(clamped * (count - 1));
}

export function nearestSlot(ratio: number, count: number): number {
    const clamped: number = Math.min(1, Math.max(0, ratio));
    return Math.min(count - 1, Math.floor(clamped * count));
}
