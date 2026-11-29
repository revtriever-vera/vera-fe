import { AUDIO_EXAMPLE_KEYS, EXAMPLE_KEYS, type ExampleKey } from '../types';

export interface ExampleContext {
    readonly audioEnabled: boolean;
    readonly calendarConnected: boolean;
}

export function exampleKeys({ audioEnabled, calendarConnected }: ExampleContext): readonly ExampleKey[] {
    if (!audioEnabled) {
        return EXAMPLE_KEYS;
    }
    return calendarConnected ? AUDIO_EXAMPLE_KEYS.withCalendar : AUDIO_EXAMPLE_KEYS.withoutCalendar;
}
