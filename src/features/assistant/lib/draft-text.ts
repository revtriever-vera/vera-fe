const RULE_ROW: RegExp = /^\|(?:\s*:?-+:?\s*\|)+$/;

function isTableRow(line: string): boolean {
    const trimmed: string = line.trim();
    return trimmed.length > 1 && trimmed.startsWith('|') && trimmed.endsWith('|');
}

function trailingTableStart(lines: readonly string[]): number {
    let start: number = lines.length;
    while (start > 0 && isTableRow(lines[start - 1] ?? '')) {
        start -= 1;
    }
    return start;
}

export function draftTextOf(text: string): string {
    const lines: readonly string[] = text.split('\n');
    const start: number = trailingTableStart(lines);
    const rule: string = (lines[start + 1] ?? '').trim();
    if (start === lines.length || RULE_ROW.test(rule)) {
        return text;
    }
    return lines.slice(0, start).join('\n').trimEnd();
}
