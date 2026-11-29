import { useContext, type ReactElement } from 'react';
import { ExplainSlotContext } from './explain-slot';
import type { ExplainProps } from './explain-topic.types';

export function Explain(props: ExplainProps): ReactElement {
    const { Explain: Slot } = useContext(ExplainSlotContext);
    return <Slot {...props} />;
}
