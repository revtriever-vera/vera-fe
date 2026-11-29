import type { ReactElement } from 'react';
import type { ExplainBlockContent, ExplainRow } from '../lib/explain-rows';

export type ExplainBlockProps = ExplainBlockContent;

export function ExplainBlock({ heading, formula, rows, notes }: ExplainBlockProps): ReactElement {
    return (
        <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-content">{heading}</h3>
            <p className="text-sm text-content-muted">{formula}</p>
            <dl className="flex flex-col gap-1 text-sm">
                {rows.map((row: ExplainRow): ReactElement => (
                    <div key={row.label} className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <dt className="text-content-muted">{row.label}</dt>
                        <dd className="numeric font-semibold text-content">{row.value}</dd>
                    </div>
                ))}
            </dl>
            {notes.map((note: string): ReactElement => (
                <p key={note} className="text-xs text-content-muted">
                    {note}
                </p>
            ))}
        </section>
    );
}
