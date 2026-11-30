function trimZeros(text: string): string {
    if (!text.includes('.')) {
        return text;
    }
    let end: number = text.length;
    while (text[end - 1] === '0') {
        end -= 1;
    }
    const trimmed: string = text.slice(0, end);
    return trimmed.endsWith('.') ? trimmed.slice(0, -1) : trimmed;
}

const EPSILON: number = 1e-9;

export function floorToDecimals(value: number, decimals: number): string | null {
    if (!Number.isFinite(value) || value <= 0) {
        return null;
    }
    const factor: number = 10 ** decimals;
    const floored: number = Math.floor(value * factor + EPSILON) / factor;
    return floored > 0 ? trimZeros(floored.toFixed(decimals)) : null;
}
