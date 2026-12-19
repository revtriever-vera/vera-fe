import { useCallback, useEffect, useState } from 'react';

const TICK_MS: number = 1000;

export interface Countdown {
    readonly secondsLeft: number;
    readonly start: (seconds: number) => void;
}

export function useCountdown(): Countdown {
    const [deadline, setDeadline] = useState<number>(0);
    const [now, setNow] = useState<number>(0);

    useEffect((): (() => void) | undefined => {
        if (deadline === 0) {
            return undefined;
        }
        const timer: number = window.setInterval((): void => {
            const current: number = Date.now();
            setNow(current);
            if (current >= deadline) {
                window.clearInterval(timer);
            }
        }, TICK_MS);
        return (): void => {
            window.clearInterval(timer);
        };
    }, [deadline]);

    const start: (seconds: number) => void = useCallback((seconds: number): void => {
        const current: number = Date.now();
        setNow(current);
        setDeadline(current + seconds * TICK_MS);
    }, []);

    return { secondsLeft: Math.max(0, Math.ceil((deadline - now) / TICK_MS)), start };
}
