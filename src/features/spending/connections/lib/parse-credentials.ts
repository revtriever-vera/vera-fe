import { z } from 'zod';
import type { SaveCredentialsBody } from '../types';

const LABEL: RegExp = /^client[\s_-]*(id|secret)\b\s*[:=]?\s*/i;
const SEPARATOR: RegExp = /[\s/,;](?=client[\s_-]*(?:id|secret)\b)/i;
const UUID: z.ZodString = z.string().uuid();

function labeledPair(first: string, second: string): SaveCredentialsBody | null {
    const left: string | undefined = LABEL.exec(first)?.[1]?.toLowerCase();
    const right: string | undefined = LABEL.exec(second)?.[1]?.toLowerCase();
    if (left === undefined || right === undefined || left === right) {
        return null;
    }
    const [id, secret] = left === 'id' ? [first, second] : [second, first];
    return { clientId: id.replace(LABEL, ''), clientSecret: secret.replace(LABEL, '') };
}

export function parseCredentials(text: string): Partial<SaveCredentialsBody> | null {
    const value: string = text.trim();
    const [first, second, extra] = value.split(SEPARATOR);
    if (first === undefined || extra !== undefined) {
        return null;
    }
    if (second !== undefined) {
        return labeledPair(
            first
                .trim()
                .replace(/\s[/,;]$/, '')
                .trim(),
            second
        );
    }
    const label: string | undefined = LABEL.exec(value)?.[1]?.toLowerCase();
    if (label !== undefined) {
        const field: string = value.replace(LABEL, '');
        return label === 'id' ? { clientId: field } : { clientSecret: field };
    }
    return unlabeledPair(value);
}

function unlabeledPair(value: string): SaveCredentialsBody | null {
    const [a, b, rest] = value.replace(' / ', ' ').split(/\s+/);
    if (!a || !b || rest !== undefined) {
        return null;
    }
    if (UUID.safeParse(a).success) {
        return { clientId: a, clientSecret: b };
    }
    return UUID.safeParse(b).success ? { clientId: b, clientSecret: a } : null;
}
