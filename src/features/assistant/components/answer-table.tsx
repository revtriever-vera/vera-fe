import type { ReactElement } from 'react';
import { cn } from '@/shared/lib/cn';
import { numericColumns } from '../lib/answer-blocks';
import { AnswerInline } from './answer-inline';

export interface AnswerTableProps {
    readonly header: readonly string[];
    readonly rows: readonly (readonly string[])[];
}

interface ShapeProps extends AnswerTableProps {
    readonly numeric: readonly boolean[];
    readonly className?: string;
}

const MAX_NARROW_COLUMNS: number = 3;

function cellClass(numeric: boolean | undefined): string {
    return cn('px-3 py-1.5 align-top first:ps-0 last:pe-0', numeric === true ? 'text-end whitespace-nowrap tabular-nums' : 'text-start');
}

function GridTable({ header, rows, numeric, className }: ShapeProps): ReactElement {
    return (
        <div className={cn('max-w-full overflow-x-auto', className)}>
            <table className="border-collapse text-sm">
                <thead>
                    <tr className="border-b border-border-strong">
                        {header.map((title: string, column: number): ReactElement => (
                            <th
                                key={`${String(column)}-${title}`}
                                scope="col"
                                className={cn(cellClass(numeric[column]), 'text-xs font-semibold text-content-muted')}
                            >
                                <AnswerInline text={title} />
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row: readonly string[], line: number): ReactElement => (
                        <tr key={`${String(line)}-${row.join('|')}`} className="border-b border-border last:border-0">
                            {row.map((cell: string, column: number): ReactElement => (
                                <td key={`${String(column)}-${cell}`} className={cellClass(numeric[column])}>
                                    <AnswerInline text={cell} />
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function StackedRow({
    header,
    row,
    numeric
}: {
    readonly header: readonly string[];
    readonly row: readonly string[];
    readonly numeric: readonly boolean[];
}): ReactElement {
    const [title = '', ...values] = row;
    return (
        <li className="flex flex-col gap-1 rounded-control bg-surface px-3 py-2">
            <p className="m-0 font-semibold">
                <AnswerInline text={title} />
            </p>
            <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5">
                {values.map((value: string, index: number): ReactElement => (
                    <div key={`${String(index)}-${value}`} className="contents">
                        <dt className="text-content-muted">
                            <AnswerInline text={header[index + 1] ?? ''} />
                        </dt>
                        <dd className={cn('m-0 text-end', numeric[index + 1] === true && 'tabular-nums')}>
                            <AnswerInline text={value} />
                        </dd>
                    </div>
                ))}
            </dl>
        </li>
    );
}

function StackedRows({ header, rows, numeric, className }: ShapeProps): ReactElement {
    return (
        <ul className={cn('m-0 flex list-none flex-col gap-2 p-0', className)}>
            {rows.map((row: readonly string[], line: number): ReactElement => (
                <StackedRow key={`${String(line)}-${row.join('|')}`} header={header} row={row} numeric={numeric} />
            ))}
        </ul>
    );
}

export function AnswerTable({ header, rows }: AnswerTableProps): ReactElement {
    const numeric: readonly boolean[] = numericColumns(rows, header.length);
    if (header.length <= MAX_NARROW_COLUMNS) {
        return <GridTable header={header} rows={rows} numeric={numeric} />;
    }
    return (
        <>
            <GridTable header={header} rows={rows} numeric={numeric} className="hidden @lg:block" />
            <StackedRows header={header} rows={rows} numeric={numeric} className="@lg:hidden" />
        </>
    );
}
