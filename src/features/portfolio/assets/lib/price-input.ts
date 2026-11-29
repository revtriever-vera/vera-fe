import type { SupportedLocale } from '@/shared/lib/locale';

const NOISE: RegExp = /[^\d.,-]/g;
const PRICE_PATTERN: RegExp = /^\d+(\.\d+)?$/;
const MAX_INTEGER_DIGITS: number = 16;
const MAX_DECIMALS: number = 10;

function withoutAll(text: string, mark: string): string {
    return text.split(mark).join('');
}

function count(text: string, mark: string): number {
    return text.split(mark).length - 1;
}

function decimalOf(text: string): string {
    const lastComma: number = text.lastIndexOf(',');
    const lastDot: number = text.lastIndexOf('.');
    if (lastComma !== -1 && lastDot !== -1) {
        const decimal: string = lastComma > lastDot ? ',' : '.';
        const thousands: string = decimal === ',' ? '.' : ',';
        return withoutAll(text, thousands).replace(decimal, '.');
    }
    const mark: string = lastComma === -1 ? '.' : ',';
    return count(text, mark) > 1 ? withoutAll(text, mark) : text.replace(mark, '.');
}

export function parsePriceInput(text: string): string {
    return decimalOf(text.replace(NOISE, ''));
}

export function isValidPrice(price: string): boolean {
    if (!PRICE_PATTERN.test(price) || Number(price) <= 0) {
        return false;
    }
    const [integer = '', fraction = '']: string[] = price.split('.');
    return integer.length <= MAX_INTEGER_DIGITS && fraction.length <= MAX_DECIMALS;
}

export function toPriceInput(price: string, locale: SupportedLocale): string {
    const separator: string =
        new Intl.NumberFormat(locale).formatToParts(1.5).find((part: Intl.NumberFormatPart): boolean => part.type === 'decimal')?.value ??
        '.';
    return price.replace('.', separator);
}
