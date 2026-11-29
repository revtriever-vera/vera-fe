import type {
    InboxAddress,
    InboxAttachment,
    InboxConfirmResult,
    InboxItem,
    InboxItemList,
    InboxPreview,
    InboxSender,
    InboxSettings
} from '@/features/spending/inbox/types';

export const INBOX_ADDRESS: string = 'extrato+7k2m9q4x8d3f6h1j5n0p2r4t6v@inbox.example.com';

export function inboxAddress(overrides: Partial<InboxAddress> = {}): InboxAddress {
    return { address: INBOX_ADDRESS, enabled: true, createdAt: '2026-11-28T12:00:00.000Z', rotatedAt: null, ...overrides };
}

export function inboxSettings(overrides: Partial<InboxSettings> = {}): InboxSettings {
    return { readAttachmentsWithModel: false, updatedAt: null, ...overrides };
}

export function inboxPreview(overrides: Partial<InboxPreview> = {}): InboxPreview {
    return {
        origin: 'file',
        transactions: 42,
        periodStart: '2026-10-28',
        periodEnd: '2026-11-27',
        currency: 'BRL',
        inflowMinor: 150000,
        outflowMinor: 318790,
        pagesNotRead: 0,
        institution: 'Banco Exemplo',
        suggestedAccountId: null,
        alreadyImportedAt: null,
        uncategorized: 7,
        ...overrides
    };
}

export function inboxAttachment(overrides: Partial<InboxAttachment> = {}): InboxAttachment {
    return { id: 'att-1', fileName: 'extrato.ofx', kind: 'ofx', sizeBytes: 18204, reading: null, ...overrides };
}

export function readyAttachment(preview: Partial<InboxPreview> = {}): InboxAttachment {
    return inboxAttachment({ reading: { status: 'ready', reason: null, preview: inboxPreview(preview) } });
}

export function inboxItem(overrides: Partial<InboxItem> = {}): InboxItem {
    return {
        id: '0199c3a0-7777-7c52-9d0e-3f6a1b2c4d5e',
        from: 'faturas@banco-exemplo.com.br',
        subject: 'Seu extrato chegou',
        sentAt: '2026-11-28T11:58:00.000Z',
        receivedAt: '2026-11-28T12:00:00.000Z',
        senderStatus: 'known',
        status: 'ready',
        statusReason: null,
        forwardingCode: null,
        confirmedAt: null,
        expiresAt: '2026-12-05T12:00:00.000Z',
        attachments: [readyAttachment()],
        attachmentsDiscarded: 0,
        ...overrides
    };
}

export function inboxItems(...items: InboxItem[]): InboxItemList {
    return { items };
}

export function inboxSender(overrides: Partial<InboxSender> = {}): InboxSender {
    return { id: 'sender-1', email: 'faturas@banco-exemplo.com.br', acceptedAt: '2026-11-28T12:01:00.000Z', ...overrides };
}

export function confirmResult(overrides: Partial<InboxConfirmResult['imports'][number]> = {}): InboxConfirmResult {
    return {
        item: inboxItem({ status: 'confirmed', confirmedAt: '2026-11-28T12:05:00.000Z', attachments: [] }),
        imports: [
            {
                importId: 'imp-email-1',
                accountId: 'acc-1',
                accountName: 'Nubank Cartão',
                inserted: 42,
                duplicates: 0,
                uncategorized: 5,
                periodStart: '2026-10-28',
                periodEnd: '2026-11-27',
                ...overrides
            }
        ]
    };
}

export function inboxProblem(type: string, status: number, meta?: Readonly<Record<string, unknown>>): Record<string, unknown> {
    return { type, title: type, status, detail: type, requestId: 'req-1', ...(meta === undefined ? {} : { meta }) };
}
