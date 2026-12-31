import { useState } from 'react';
import { track } from './analytics';
import { readTutorialProgress, writeTutorialProgress } from './tutorial-progress';

export interface TutorialProgress {
    readonly current: number;
    readonly toggle: (step: number) => void;
    readonly startForm: () => void;
}

function resume(companyId: string): number {
    const steps: readonly number[] = readTutorialProgress(companyId);
    if (!steps.includes(1)) {
        return 1;
    }
    return steps.includes(2) ? 3 : 2;
}

export function useTutorialProgress(companyId: string, configured: boolean, connected: boolean): TutorialProgress {
    const [step, setStep] = useState<number>(() => resume(companyId));
    const serverStep: number = connected ? 5 : 4;
    const current: number = configured ? serverStep : step;
    const goTo = (next: number): void => {
        setStep(next);
        writeTutorialProgress(companyId, [1, 2].slice(0, next - 1));
    };
    const toggle = (number: number): void => {
        if (number >= current) {
            track('spending_tutorial_step_checked', { step: number });
            goTo(number + 1);
            return;
        }
        goTo(number);
    };
    const startForm = (): void => {
        if (current < 3) {
            goTo(3);
        }
    };
    return { current, toggle, startForm };
}
