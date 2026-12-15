import { expect, it } from 'vitest';

type Translation = string | { readonly [key: string]: Translation };

const RESOURCES: Readonly<Record<string, Translation>> = import.meta.glob('./*/*.json', { eager: true, import: 'default' });

const ALLOWED_KEYS: ReadonlySet<string> = new Set([
    './pt-BR/spending.json.errors.connectorDisabled',
    './en/spending.json.errors.connectorDisabled',
    './pt-BR/spendingConnections.json.tutorial.s1.line2',
    './en/spendingConnections.json.tutorial.s1.line2',
    './pt-BR/spendingConnections.json.tutorial.s2.line2',
    './en/spendingConnections.json.tutorial.s2.line2'
]);

function unexpectedMentions(value: Translation, path: string): string[] {
    if (typeof value === 'string') {
        return /pluggy/i.test(value) && !ALLOWED_KEYS.has(path) ? [path] : [];
    }
    return Object.entries(value).flatMap(([key, child]: [string, Translation]): string[] => unexpectedMentions(child, `${path}.${key}`));
}

it('só cita a Pluggy no aviso de privacidade e no nome do conector do passo a passo', (): void => {
    expect(Object.keys(RESOURCES)).toEqual(expect.arrayContaining(['./pt-BR/spendingConnections.json', './en/spendingConnections.json']));
    const violations: string[] = Object.entries(RESOURCES).flatMap(([file, content]: [string, Translation]): string[] =>
        unexpectedMentions(content, file)
    );
    expect(violations).toEqual([]);
});
