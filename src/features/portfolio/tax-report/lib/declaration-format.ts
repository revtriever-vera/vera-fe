const CENTS_PER_UNIT: number = 100;
const CENT_DIGITS: number = 2;
const CNPJ_PATTERN: RegExp = /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/;

export function declarationAmount(costMinor: number): string {
    const units: number = Math.trunc(costMinor / CENTS_PER_UNIT);
    const cents: string = String(Math.abs(costMinor % CENTS_PER_UNIT)).padStart(CENT_DIGITS, '0');
    return `${String(units)},${cents}`;
}

export function formatCnpj(digits: string): string {
    return digits.replace(CNPJ_PATTERN, '$1.$2.$3/$4-$5');
}
