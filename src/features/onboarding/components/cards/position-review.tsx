import { useState, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Money } from '@/shared/ui/money';
import type { ConfirmedPosition, PositionPreview, PreviewRow } from '../../types';
import type { MessageCardProps } from './card-props';
import { CardFrame } from './card-frame';
import { PositionEditor } from './position-editor';

interface ReviewProps extends Pick<MessageCardProps, 'busy' | 'onAction'> {
    readonly preview: PositionPreview;
    readonly onBack: () => void;
}
interface RowProps {
    readonly row: PreviewRow;
    readonly index: number;
    readonly onEdit: () => void;
    readonly disabled: boolean;
}
function confirmed({ status, product, institution, amountCents, currency }: PreviewRow): ConfirmedPosition[] {
    if (status !== 'ready' || !product || !amountCents || !currency) return [];
    return [{ status, product, institution, amountCents, currency }];
}
function PositionRow({ row, index, onEdit, disabled }: RowProps): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    return (
        <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-col">
                <bdi className="font-semibold">{row.product}</bdi>
                <bdi className="text-content-muted">{row.institution}</bdi>
                {row.amountCents !== null && row.currency !== null ? <Money amountMinor={row.amountCents} currency={row.currency} /> : null}
                {confirmed(row).length === 0 ? (
                    <span>{row.status === 'ambiguous' ? t('positionAmbiguous') : t('positionUnknown')}</span>
                ) : null}
            </div>
            <Button
                variant="secondary"
                size="lg"
                disabled={disabled}
                aria-label={t('positionEditLabel', { row: index + 1 })}
                onClick={onEdit}
            >
                {t('positionEdit')}
            </Button>
        </div>
    );
}
export function PositionReview({ preview, busy, onAction, onBack }: ReviewProps): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const [rows, setRows] = useState(() => preview.positions.map((row: PreviewRow): ReviewRow => ({ ...row, key: crypto.randomUUID() })));
    const [editing, setEditing] = useState<number | null>(null);
    const positions: ConfirmedPosition[] = rows.flatMap(confirmed);
    const save = (position: ConfirmedPosition): void => {
        setRows(
            rows.map((item: ReviewRow, i: number): ReviewRow => (i === editing ? { ...position, key: item.key, classKey: null } : item))
        );
        setEditing(null);
    };
    const incomplete: boolean = positions.length !== rows.length;
    return (
        <CardFrame open>
            <h3 tabIndex={-1} ref={focusReview} className="text-base font-bold">
                {t('positionReview')}
            </h3>
            <Rows rows={rows} editing={editing} busy={busy} edit={setEditing} save={save} />
            <p>{incomplete ? t('positionMissing') : t('positionLater')}</p>
            <Button
                size="lg"
                loading={busy}
                disabled={incomplete || editing !== null}
                onClick={() => {
                    onAction({ type: 'CONFIRM_POSITIONS', positions });
                }}
            >
                {busy ? t('positionSaving') : t('positionConfirm')}
            </Button>
            <Button variant="ghost" size="lg" disabled={busy} onClick={onBack}>
                {t('positionBack')}
            </Button>
        </CardFrame>
    );
}
function focusReview(node: HTMLHeadingElement | null): void {
    node?.focus();
}

interface ReviewRow extends PreviewRow {
    readonly key: string;
}
interface RowsProps {
    readonly rows: readonly ReviewRow[];
    readonly editing: number | null;
    readonly busy: boolean;
    readonly edit: (index: number | null) => void;
    readonly save: (position: ConfirmedPosition) => void;
}
function Rows({ rows, editing, busy, edit, save }: RowsProps): ReactElement {
    return (
        <ol className="divide-y divide-border">
            {rows.map((row: ReviewRow, index: number): ReactElement => (
                <li key={row.key} className="py-2">
                    {editing === index ? (
                        <PositionEditor
                            row={row}
                            onSave={save}
                            onCancel={() => {
                                edit(null);
                            }}
                        />
                    ) : (
                        <PositionRow
                            row={row}
                            index={index}
                            disabled={busy || editing !== null}
                            onEdit={() => {
                                edit(index);
                            }}
                        />
                    )}
                </li>
            ))}
        </ol>
    );
}
