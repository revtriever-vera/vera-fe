import { http, HttpResponse, type RequestHandler } from 'msw';
import { closedState, conversation } from '../../fixtures/onboarding';

export function onboardingHandlers(): RequestHandler[] {
    return [
        http.get('*/onboarding', () => HttpResponse.json(closedState())),
        http.get('*/onboarding/conversation', () => HttpResponse.json(conversation())),
        http.post('*/onboarding/sample', () => HttpResponse.json(closedState({ sample: { active: true, available: true } }))),
        http.delete('*/onboarding/sample', () => HttpResponse.json(closedState({ sample: { active: false, available: true } })))
    ];
}

export interface SampleServer {
    readonly handlers: RequestHandler[];
    readonly calls: { readonly load: number; readonly clear: number };
    readonly isActive: () => boolean;
}

export function sampleServer(initial: { readonly active: boolean; readonly available: boolean }, loadGate?: Promise<void>): SampleServer {
    const sample: { active: boolean; available: boolean } = { ...initial };
    const calls: { load: number; clear: number } = { load: 0, clear: 0 };
    const current = (): Response => HttpResponse.json(closedState({ sample: { ...sample } }));
    return {
        calls,
        isActive: (): boolean => sample.active,
        handlers: [
            http.get('*/onboarding', current),
            http.post('*/onboarding/sample', async (): Promise<Response> => {
                await loadGate;
                calls.load += 1;
                sample.active = true;
                return current();
            }),
            http.delete('*/onboarding/sample', (): Response => {
                calls.clear += 1;
                sample.active = false;
                return current();
            })
        ]
    };
}
