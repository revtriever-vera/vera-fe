import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { Explain } from './explain';
import { ExplainSlotContext, type ExplainSlots } from './explain-slot';
import type { ExplainProps } from './explain-topic.types';

function Probe({ topic, point }: ExplainProps): ReactElement {
    return <span>{`${point}:${topic.trigger ?? ''}`}</span>;
}

const SLOTS: ExplainSlots = { Explain: Probe };

describe('Explain', () => {
    it('sem slot não renderiza nada', () => {
        const { container } = render(<Explain topic={{ trigger: 'fgc_over_limit', classKey: null }} point="fgc_alert" />);

        expect(container).toBeEmptyDOMElement();
    });

    it('com slot renderiza o componente dado com o tópico e o ponto', () => {
        render(
            <ExplainSlotContext value={SLOTS}>
                <Explain topic={{ trigger: 'fgc_over_limit', classKey: null }} point="fgc_alert" />
            </ExplainSlotContext>
        );

        expect(screen.getByText('fgc_alert:fgc_over_limit')).toBeInTheDocument();
    });
});
