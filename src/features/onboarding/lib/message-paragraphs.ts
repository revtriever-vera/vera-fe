const PARAGRAPH_BREAK: RegExp = /\n\s*\n/;

export function messageParagraphs(text: string): readonly string[] {
    return text
        .split(PARAGRAPH_BREAK)
        .map((paragraph: string): string => paragraph.trim())
        .filter((paragraph: string): boolean => paragraph !== '');
}
