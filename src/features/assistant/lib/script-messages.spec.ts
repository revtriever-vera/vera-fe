import { describe, expect, it } from 'vitest';
import { assistantMessage } from '../../../../test/fixtures/assistant';
import type { MessageView } from '../types';
import { hasFreeMessages, hasScriptMessages, visibleMessages } from './script-messages';

const SCRIPT: MessageView = assistantMessage({ id: 'script-1', text: 'Oi', payload: { open: false } });
const SYSTEM: MessageView = assistantMessage({ id: 'system-1', role: 'system', text: 'Nota', payload: {} });
const FREE: MessageView = assistantMessage({ id: 'free-1', role: 'person', text: 'Quanto gastei?' });

describe('mensagens do roteiro no copiloto', () => {
    it('esconde as notas de sistema', () => {
        expect(visibleMessages([SCRIPT, SYSTEM, FREE]).map((message) => message.id)).toEqual(['script-1', 'free-1']);
    });

    it('separa o roteiro das perguntas livres', () => {
        expect(hasFreeMessages([SCRIPT, SYSTEM])).toBe(false);
        expect(hasFreeMessages([SCRIPT, FREE])).toBe(true);
        expect(hasScriptMessages([FREE])).toBe(false);
        expect(hasScriptMessages([SCRIPT, FREE])).toBe(true);
    });
});
