export interface TextPart {
    readonly text: string;
    readonly quoted: boolean;
}

const QUOTED: RegExp = /("[^"]+")/;

export function quotedParts(text: string): readonly TextPart[] {
    return text
        .split(QUOTED)
        .filter((part: string): boolean => part !== '')
        .map((part: string): TextPart => ({ text: part, quoted: QUOTED.test(part) }));
}
