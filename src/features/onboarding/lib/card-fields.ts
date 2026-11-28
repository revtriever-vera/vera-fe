import type { ConversationCard } from '../types';

type Fields = Readonly<Record<string, unknown>>;

export interface SourceOption {
    readonly id: string;
    readonly label: string;
    readonly hint: string;
}

export interface GuideLink {
    readonly label: string;
    readonly url: string;
}

export interface DownloadGuide {
    readonly key: string;
    readonly title: string;
    readonly where: string;
    readonly steps: readonly string[];
    readonly links: readonly GuideLink[];
    readonly notes: readonly string[];
    readonly checked: boolean;
    readonly reviewedOn: string;
}

export interface UploadCardFields {
    readonly guide: DownloadGuide | null;
    readonly accept: string;
    readonly expect: string;
}

export interface ReviewPosition {
    readonly ticker: string;
    readonly name: string;
    readonly quantity: string | null;
}

export interface ReviewCardFields {
    readonly positions: readonly ReviewPosition[];
    readonly assets: number;
    readonly missingCost: boolean;
}

function isFields(value: unknown): value is Fields {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(fields: Fields, key: string): string {
    const value: unknown = fields[key];
    return typeof value === 'string' ? value : '';
}

function records(value: unknown): readonly Fields[] {
    return Array.isArray(value) ? value.filter(isFields) : [];
}

function texts(value: unknown): readonly string[] {
    return Array.isArray(value) ? value.filter((item: unknown): item is string => typeof item === 'string') : [];
}

export function readSourceOptions(card: ConversationCard): readonly SourceOption[] {
    const fields: Fields = card;
    return records(fields['options'])
        .map((option: Fields): SourceOption => ({ id: text(option, 'id'), label: text(option, 'label'), hint: text(option, 'hint') }))
        .filter((option: SourceOption): boolean => option.id !== '' && option.label !== '');
}

function readLinks(value: unknown): readonly GuideLink[] {
    return records(value)
        .map((link: Fields): GuideLink => ({ label: text(link, 'label'), url: text(link, 'url') }))
        .filter((link: GuideLink): boolean => link.label !== '' && link.url.startsWith('https://'));
}

export function readGuide(value: unknown): DownloadGuide | null {
    if (!isFields(value) || text(value, 'title') === '') {
        return null;
    }
    return {
        key: text(value, 'key'),
        title: text(value, 'title'),
        where: text(value, 'where'),
        steps: texts(value['steps']),
        links: readLinks(value['links']),
        notes: texts(value['notes']),
        checked: value['checked'] === true,
        reviewedOn: text(value, 'reviewedOn')
    };
}

export function readUploadCard(card: ConversationCard): UploadCardFields {
    const fields: Fields = card;
    return { guide: readGuide(fields['guide']), accept: text(fields, 'accept'), expect: text(fields, 'expect') };
}

export function readConsentFileName(card: ConversationCard): string {
    const fields: Fields = card;
    return text(fields, 'fileName');
}

function readPosition(fields: Fields): ReviewPosition {
    const quantity: unknown = fields['quantity'];
    return { ticker: text(fields, 'ticker'), name: text(fields, 'name'), quantity: typeof quantity === 'string' ? quantity : null };
}

export function readReviewCard(card: ConversationCard): ReviewCardFields {
    const fields: Fields = card;
    const positions: readonly ReviewPosition[] = records(fields['positions'])
        .map(readPosition)
        .filter((position: ReviewPosition): boolean => position.ticker !== '');
    const assets: unknown = fields['assets'];
    return {
        positions,
        assets: typeof assets === 'number' ? assets : positions.length,
        missingCost: fields['missingCost'] === true
    };
}
