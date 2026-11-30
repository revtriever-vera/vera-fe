import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, beforeEach, vi } from 'vitest';
import { resetAnalytics, track } from '@/shared/lib/analytics';
import { i18n } from '@/shared/lib/i18n';
import { installIntersectionObserverStub, resetIntersectionObserverStub } from './intersection-observer';
import { server } from './msw/server';
import { disposeRenderedClients } from './rendered-clients';

vi.mock('@/shared/lib/analytics', () => ({
    track: vi.fn(),
    initAnalytics: vi.fn(),
    resetAnalytics: vi.fn(),
    isAnalyticsEnabled: vi.fn((): boolean => false)
}));

configure({ asyncUtilTimeout: 5000 });

function polyfillPointerCapture(): void {
    Element.prototype.hasPointerCapture = (): boolean => false;
    Element.prototype.setPointerCapture = (): void => undefined;
    Element.prototype.releasePointerCapture = (): void => undefined;
}

function polyfillResizeObserver(): void {
    globalThis.ResizeObserver = class {
        observe(): void {}
        unobserve(): void {}
        disconnect(): void {}
    };
}

beforeAll(() => {
    polyfillResizeObserver();
    installIntersectionObserverStub();
    window.scrollTo = vi.fn();
    Element.prototype.scrollIntoView = vi.fn();
    polyfillPointerCapture();
    server.listen({ onUnhandledRequest: 'error' });
});

beforeEach(async () => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('pt-BR');
    await i18n.changeLanguage('pt-BR');
});

afterEach(async () => {
    vi.mocked(track).mockClear();
    vi.mocked(resetAnalytics).mockClear();
    cleanup();
    resetIntersectionObserverStub();
    await disposeRenderedClients();
    server.resetHandlers();
});

afterAll(() => {
    server.close();
});
