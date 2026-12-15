export type AnswerBlock =
    | { readonly kind: 'paragraph'; readonly key: string; readonly text: string }
    | { readonly kind: 'list'; readonly key: string; readonly ordered: boolean; readonly start: number; readonly items: readonly string[] }
    | { readonly kind: 'table'; readonly key: string; readonly header: readonly string[]; readonly rows: readonly (readonly string[])[] };

type LineKind = 'blank' | 'bullet' | 'numbered' | 'table' | 'heading' | 'text';

interface LineGroup {
    readonly kind: Exclude<LineKind, 'blank'>;
    readonly start: number;
    readonly lines: string[];
}

const BULLET: RegExp = /^[-*•]\s/;
const NUMBERED: RegExp = /^(\d{1,3})[.)]\s/;
const HEADING: RegExp = /^#{1,6}\s/;
const RULE_CELL: RegExp = /^:?-{3,}:?$/;
const GROUPED: ReadonlySet<LineKind> = new Set<LineKind>(['bullet', 'numbered', 'table', 'text']);

function isTableRow(trimmed: string): boolean {
    return trimmed.length > 1 && trimmed.startsWith('|') && trimmed.endsWith('|');
}

function lineKind(line: string): LineKind {
    const trimmed: string = line.trim();
    if (trimmed === '') {
        return 'blank';
    }
    if (isTableRow(trimmed)) {
        return 'table';
    }
    if (HEADING.test(trimmed)) {
        return 'heading';
    }
    if (BULLET.test(trimmed)) {
        return 'bullet';
    }
    return NUMBERED.test(trimmed) ? 'numbered' : 'text';
}

function groupLines(text: string): readonly LineGroup[] {
    const groups: LineGroup[] = [];
    let open: boolean = false;
    text.split('\n').forEach((line: string, index: number): void => {
        const kind: LineKind = lineKind(line);
        if (kind === 'blank') {
            open = false;
            return;
        }
        const last: LineGroup | undefined = groups.at(-1);
        if (open && last?.kind === kind && GROUPED.has(kind)) {
            last.lines.push(line);
            return;
        }
        groups.push({ kind, start: index, lines: [line] });
        open = true;
    });
    return groups;
}

export function tableCells(row: string): readonly string[] {
    return row
        .trim()
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((cell: string): string => cell.trim());
}

function isRule(row: string): boolean {
    return tableCells(row).every((cell: string): boolean => RULE_CELL.test(cell));
}

function fitRow(cells: readonly string[], width: number): readonly string[] {
    return Array.from({ length: width }, (_: unknown, index: number): string => cells[index] ?? '');
}

function tableBlock(group: LineGroup): AnswerBlock {
    const [head, rule, ...body] = group.lines;
    const key: string = `table-${String(group.start)}`;
    if (head === undefined || rule === undefined || !isRule(rule)) {
        return { kind: 'paragraph', key, text: group.lines.join('\n') };
    }
    const header: readonly string[] = tableCells(head);
    return { kind: 'table', key, header, rows: body.map((row: string): readonly string[] => fitRow(tableCells(row), header.length)) };
}

function listItem(line: string, ordered: boolean): string {
    const trimmed: string = line.trim();
    return ordered ? trimmed.slice(trimmed.search(/[.)]/) + 1).trim() : trimmed.slice(1).trim();
}

function listBlock(group: LineGroup): AnswerBlock {
    const ordered: boolean = group.kind === 'numbered';
    const items: readonly string[] = group.lines.map((line: string): string => listItem(line, ordered));
    const start: number = ordered ? Number(NUMBERED.exec(group.lines[0]?.trim() ?? '')?.[1] ?? '1') : 1;
    return { kind: 'list', key: `list-${String(group.start)}`, ordered, start, items };
}

function withoutClosingHashes(text: string): string {
    let end: number = text.length;
    while (end > 0 && text[end - 1] === '#') {
        end -= 1;
    }
    return text.slice(0, end);
}

function headingBlock(group: LineGroup): AnswerBlock {
    const title: string = withoutClosingHashes((group.lines[0] ?? '').trim().replace(/^#+/, ''))
        .replaceAll('**', '')
        .trim();
    return { kind: 'paragraph', key: `heading-${String(group.start)}`, text: `**${title}**` };
}

function toBlock(group: LineGroup): AnswerBlock {
    if (group.kind === 'table') {
        return tableBlock(group);
    }
    if (group.kind === 'bullet' || group.kind === 'numbered') {
        return listBlock(group);
    }
    if (group.kind === 'heading') {
        return headingBlock(group);
    }
    return { kind: 'paragraph', key: `text-${String(group.start)}`, text: group.lines.join('\n').trim() };
}

export function splitBlocks(text: string): readonly AnswerBlock[] {
    return groupLines(text.replaceAll('\r\n', '\n')).map(toBlock);
}

const NUMERIC_CELL: RegExp = /^[-+−]?(?:R\$|US\$|€|\$)?[-+−]?\d[\d.,]*(?:%|pp|p\.p\.)?$/;

export function numericColumns(rows: readonly (readonly string[])[], width: number): readonly boolean[] {
    return Array.from({ length: width }, (_: unknown, column: number): boolean => {
        const cells: readonly string[] = rows
            .map((row: readonly string[]): string => row[column] ?? '')
            .filter((cell: string): boolean => cell !== '');
        return (
            cells.length > 0 && cells.every((cell: string): boolean => NUMERIC_CELL.test(cell.replaceAll('**', '').replaceAll(/\s/g, '')))
        );
    });
}
