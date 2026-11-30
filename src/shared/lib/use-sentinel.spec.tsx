import { act, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { triggerIntersection } from '../../../test/intersection-observer';
import { useSentinel } from './use-sentinel';

interface ProbeProps {
    readonly onVisible: () => void;
    readonly enabled: boolean;
}

function Probe({ onVisible, enabled }: ProbeProps): ReactElement {
    const ref: (node: Element | null) => void = useSentinel({ onVisible, enabled });
    return <div ref={ref} data-testid="sentinel" />;
}

function enter(): void {
    act((): void => {
        triggerIntersection(screen.getByTestId('sentinel'), true);
    });
}

describe('useSentinel', () => {
    it('avisa uma vez a cada entrada na tela', () => {
        const onVisible: () => void = vi.fn();
        render(<Probe onVisible={onVisible} enabled />);

        enter();
        expect(onVisible).toHaveBeenCalledTimes(1);

        enter();
        expect(onVisible).toHaveBeenCalledTimes(2);
    });

    it('não avisa quando o elemento sai da tela', () => {
        const onVisible: () => void = vi.fn();
        render(<Probe onVisible={onVisible} enabled />);

        act((): void => {
            triggerIntersection(screen.getByTestId('sentinel'), false);
        });

        expect(onVisible).not.toHaveBeenCalled();
    });

    it('não avisa enquanto está desligado, como durante o carregamento', () => {
        const onVisible: () => void = vi.fn();
        const { rerender } = render(<Probe onVisible={onVisible} enabled={false} />);

        enter();
        expect(onVisible).not.toHaveBeenCalled();

        rerender(<Probe onVisible={onVisible} enabled />);
        enter();
        expect(onVisible).toHaveBeenCalledTimes(1);
    });

    it('usa sempre a última função recebida', () => {
        const first: () => void = vi.fn();
        const second: () => void = vi.fn();
        const { rerender } = render(<Probe onVisible={first} enabled />);

        rerender(<Probe onVisible={second} enabled />);
        enter();

        expect(first).not.toHaveBeenCalled();
        expect(second).toHaveBeenCalledTimes(1);
    });

    it('desliga o observador ao desmontar', () => {
        const onVisible: () => void = vi.fn();
        const { unmount } = render(<Probe onVisible={onVisible} enabled />);
        const node: HTMLElement = screen.getByTestId('sentinel');

        unmount();
        triggerIntersection(node, true);

        expect(onVisible).not.toHaveBeenCalled();
    });
});
