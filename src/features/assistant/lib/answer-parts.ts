export type AnswerPart =
    | { readonly kind: 'text'; readonly text: string; readonly offset: number }
    | { readonly kind: 'bold'; readonly text: string; readonly offset: number }
    | { readonly kind: 'link'; readonly text: string; readonly href: string; readonly offset: number };

const TOKEN_PATTERN: RegExp = /\*\*([^*]{1,300})\*\*|\[([^\]]{1,200})\]\((\/(?!\/)[^)\s]{0,300})\)/g;
const MONEY_SPACE: RegExp = /(R\$|US\$|€) (?=-?\d)/g;

export function keepMoneyTogether(text: string): string {
    return text.replaceAll(MONEY_SPACE, '$1\u00a0');
}

export function splitAnswer(line: string): readonly AnswerPart[] {
    const parts: AnswerPart[] = [];
    let cursor: number = 0;
    for (const match of line.matchAll(TOKEN_PATTERN)) {
        if (match.index > cursor) {
            parts.push({ kind: 'text', text: keepMoneyTogether(line.slice(cursor, match.index)), offset: cursor });
        }
        const [, bold, label, href] = match;
        parts.push(
            bold === undefined
                ? { kind: 'link', text: label ?? '', href: href ?? '/', offset: match.index }
                : { kind: 'bold', text: keepMoneyTogether(bold), offset: match.index }
        );
        cursor = match.index + match[0].length;
    }
    if (cursor < line.length) {
        parts.push({ kind: 'text', text: keepMoneyTogether(line.slice(cursor)), offset: cursor });
    }
    return parts;
}
