import type { SpendingConnectionsKey } from '../types';

export interface TutorialStepDefinition {
    readonly step: number;
    readonly title: SpendingConnectionsKey;
    readonly lines: readonly SpendingConnectionsKey[];
}

export const TUTORIAL_STEPS: readonly TutorialStepDefinition[] = [
    { step: 1, title: 'tutorial.s1.title', lines: ['tutorial.s1.line1', 'tutorial.s1.line2'] },
    { step: 2, title: 'tutorial.s2.title', lines: ['tutorial.s2.line1', 'tutorial.s2.line2', 'tutorial.s2.line3'] },
    { step: 3, title: 'tutorial.s3.title', lines: ['tutorial.s3.line1'] },
    { step: 4, title: 'tutorial.s4.title', lines: ['tutorial.s4.line1'] }
];
