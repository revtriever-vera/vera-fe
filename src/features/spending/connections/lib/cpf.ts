const CPF_LENGTH: number = 11;
const FIRST_WEIGHTS: readonly number[] = [10, 9, 8, 7, 6, 5, 4, 3, 2];
const SECOND_WEIGHTS: readonly number[] = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
const MODULO: number = 11;
const MIN_REMAINDER: number = 2;

export function digitsOnly(raw: string): string {
    return raw.replaceAll(/\D/g, '');
}

export function formatCpf(raw: string): string {
    const digits: string = digitsOnly(raw).slice(0, CPF_LENGTH);
    if (digits.length <= 3) {
        return digits;
    }
    if (digits.length <= 6) {
        return `${digits.slice(0, 3)}.${digits.slice(3)}`;
    }
    if (digits.length <= 9) {
        return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
    }
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

function checkDigit(digits: readonly number[], weights: readonly number[]): number {
    const sum: number = weights.reduce((total: number, weight: number, index: number): number => total + weight * (digits[index] ?? 0), 0);
    const remainder: number = sum % MODULO;
    return remainder < MIN_REMAINDER ? 0 : MODULO - remainder;
}

export function isValidCpf(raw: string): boolean {
    const cleaned: string = digitsOnly(raw);
    if (cleaned.length !== CPF_LENGTH) {
        return false;
    }
    const digits: number[] = Array.from(cleaned, Number);
    if (new Set<number>(digits).size <= 1) {
        return false;
    }
    return digits[9] === checkDigit(digits, FIRST_WEIGHTS) && digits[10] === checkDigit(digits, SECOND_WEIGHTS);
}
