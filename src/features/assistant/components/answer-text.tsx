import type { ReactElement } from 'react';
import { splitBlocks, type AnswerBlock } from '../lib/answer-blocks';
import { AnswerInline } from './answer-inline';
import { AnswerTable } from './answer-table';

function ListItems({ items }: { readonly items: readonly string[] }): ReactElement {
    return (
        <>
            {items.map((item: string, index: number): ReactElement => (
                <li key={`${String(index)}-${item}`} className="ps-1">
                    <AnswerInline text={item} />
                </li>
            ))}
        </>
    );
}

function Block({ block }: { readonly block: AnswerBlock }): ReactElement {
    if (block.kind === 'table') {
        return <AnswerTable header={block.header} rows={block.rows} />;
    }
    if (block.kind === 'list' && block.ordered) {
        return (
            <ol start={block.start} className="m-0 flex list-decimal flex-col gap-1 ps-5 marker:text-content-muted">
                <ListItems items={block.items} />
            </ol>
        );
    }
    if (block.kind === 'list') {
        return (
            <ul className="m-0 flex list-disc flex-col gap-1 ps-5 marker:text-content-muted">
                <ListItems items={block.items} />
            </ul>
        );
    }
    return (
        <p className="m-0 whitespace-pre-line">
            <AnswerInline text={block.text} />
        </p>
    );
}

export function AnswerText({ text }: { readonly text: string }): ReactElement {
    return (
        <div className="@container flex min-w-0 flex-col gap-2">
            {splitBlocks(text).map((block: AnswerBlock): ReactElement => (
                <Block key={block.key} block={block} />
            ))}
        </div>
    );
}
