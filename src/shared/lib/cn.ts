import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge, type ClassNameValue } from 'tailwind-merge';

const SPACING_TOKENS: readonly string[] = ['page-x', 'page-y', 'section'];

const twMerge: (...classLists: ClassNameValue[]) => string = extendTailwindMerge({
    extend: { theme: { spacing: [...SPACING_TOKENS] } }
});

export function cn(...inputs: ClassValue[]): string {
    return twMerge(clsx(inputs));
}
