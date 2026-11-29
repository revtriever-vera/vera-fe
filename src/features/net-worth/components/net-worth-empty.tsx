import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { KIND_ICONS } from '../lib/kind-icons';
import { NET_WORTH_KINDS, type NetWorthKind } from '../types';

export interface NetWorthEmptyProps {
    readonly onPick: (kind: NetWorthKind) => void;
}

const SHORTCUT: string =
    'inline-flex min-h-10 items-center gap-2 rounded-control border border-border bg-surface px-3 text-sm font-medium text-content transition-colors hover:bg-surface-muted';

function Shortcuts({ onPick }: NetWorthEmptyProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    return (
        <ul aria-label={t('empty.shortcuts')} className="flex flex-wrap gap-2">
            {NET_WORTH_KINDS.map((kind: NetWorthKind): ReactElement => {
                const Icon: (typeof KIND_ICONS)[NetWorthKind] = KIND_ICONS[kind];
                return (
                    <li key={kind}>
                        <button
                            type="button"
                            className={SHORTCUT}
                            onClick={(): void => {
                                onPick(kind);
                            }}
                        >
                            <Icon aria-hidden="true" className="size-4 text-content-muted" />
                            {t(`kinds.${kind}`)}
                        </button>
                    </li>
                );
            })}
        </ul>
    );
}

export function NetWorthEmpty({ onPick }: NetWorthEmptyProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const { canEdit } = useRole();
    return (
        <section className="surface-card flex flex-col gap-3 p-5">
            <h2 className="text-base font-semibold text-content">{t('empty.title')}</h2>
            <p className="text-sm text-content-muted">{canEdit ? t('empty.description') : t('empty.viewer')}</p>
            {canEdit ? <Shortcuts onPick={onPick} /> : null}
        </section>
    );
}
