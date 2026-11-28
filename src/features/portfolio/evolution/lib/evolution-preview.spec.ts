import { describe, expect, it } from 'vitest';
import { buildingEvolution, emptyEvolutionResponse, readyEvolution } from '../../../../../test/fixtures/evolution';
import { previewView, type PreviewView } from './evolution-preview';

describe('previewView', () => {
    it('antes da resposta, segue o status que veio no cartão', () => {
        expect(previewView({ data: undefined, failed: false, sent: 'building' }).kind).toBe('building');
        expect(previewView({ data: undefined, failed: false, sent: 'ready' }).kind).toBe('loading');
        expect(previewView({ data: undefined, failed: false, sent: 'empty' }).kind).toBe('none');
    });

    it('com a leitura falhando, não mostra linha nem Montando…', () => {
        expect(previewView({ data: undefined, failed: true, sent: 'building' }).kind).toBe('none');
    });

    it('a resposta vence o status do cartão', () => {
        expect(previewView({ data: buildingEvolution(), failed: false, sent: 'ready' }).kind).toBe('building');
        expect(previewView({ data: emptyEvolutionResponse(), failed: false, sent: 'building' }).kind).toBe('none');
    });

    it('pronta, traz os pontos e o valor de hoje na moeda base', () => {
        const view: PreviewView = previewView({ data: readyEvolution(), failed: false, sent: 'building' });
        expect(view).toMatchObject({ kind: 'line', todayMinor: 11_600_000, currency: 'BRL' });
    });

    it('pronta sem pontos não desenha nada', () => {
        expect(previewView({ data: readyEvolution({ points: [] }), failed: false, sent: 'ready' }).kind).toBe('none');
    });
});
