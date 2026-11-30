const PLAIN_DECIMAL: RegExp = /^\d+(\.\d+)?$/;

function fractionOf(text: string): string {
    return text.split('.')[1] ?? '';
}

function scaled(text: string, places: number): bigint {
    const [whole = '0'] = text.split('.');
    return BigInt(`${whole}${fractionOf(text).padEnd(places, '0')}`);
}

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

export function addDecimalText(a: string, b: string): string | null {
    if (!PLAIN_DECIMAL.test(a) || !PLAIN_DECIMAL.test(b)) {
        return null;
    }
    const places: number = Math.max(fractionOf(a).length, fractionOf(b).length);
    const digits: string = (scaled(a, places) + scaled(b, places)).toString().padStart(places + 1, '0');
    if (places === 0) {
        return digits;
    }
    return trimZeros(`${digits.slice(0, -places)}.${digits.slice(-places)}`);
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
