export function acceptLabel(accept: string): string | null {
    const kinds: readonly string[] = accept
        .split(',')
        .map((item: string): string => item.trim().replace(/^\./, '').toUpperCase())
        .filter((item: string): boolean => item !== '');
    return kinds.length === 0 ? null : kinds.join(', ');
}
