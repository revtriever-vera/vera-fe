import { describe, expect, it } from 'vitest';
import { inboxAttachment, inboxItem, inboxItems, readyAttachment } from '../../../../../test/fixtures/spending-inbox';
import { pendingCountOf, readingPollInterval, READING_POLL_MS } from '../api/use-inbox-items.query';
import type { InboxAttachment, InboxItemList } from '../types';
import { firstPreview, needsReadAction, readyAttachments, type ReadyAttachment } from './item-view';

describe('item view', () => {
    it('separa os anexos lidos dos que não foram', () => {
        const unread: InboxAttachment = inboxAttachment({ id: 'att-2' });
        const ready: InboxAttachment = readyAttachment({ institution: 'Banco Exemplo' });

        expect(readyAttachments([unread, ready]).map((entry: ReadyAttachment): string => entry.attachment.id)).toEqual(['att-1']);
        expect(firstPreview([unread])).toBeNull();
        expect(firstPreview([ready])?.institution).toBe('Banco Exemplo');
    });

    it('pede leitura em precisa de permissão e em limite de IA', () => {
        expect(needsReadAction('needs_permission')).toBe(true);
        expect(needsReadAction('cap_reached')).toBe(true);
        expect(needsReadAction('ready')).toBe(false);
    });

    it('conta como pendente o pronto, o remetente novo e a confirmação do Gmail', () => {
        const list: InboxItemList = inboxItems(
            inboxItem({ id: 'a', status: 'ready' }),
            inboxItem({ id: 'b', status: 'new_sender' }),
            inboxItem({ id: 'c', status: 'forwarding_confirmation' }),
            inboxItem({ id: 'd', status: 'unreadable' }),
            inboxItem({ id: 'e', status: 'received' })
        );

        expect(pendingCountOf(list)).toEqual({ count: 3 });
    });

    it('volta a buscar a lista só enquanto algum e-mail está sendo lido', () => {
        expect(readingPollInterval(inboxItems(inboxItem({ status: 'received' })))).toBe(READING_POLL_MS);
        expect(readingPollInterval(inboxItems(inboxItem()))).toBe(false);
        expect(readingPollInterval(undefined)).toBe(false);
    });
});
